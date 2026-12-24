import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { BrowserProvider, Contract, JsonRpcProvider } from "ethers";
import artifact from "../contracts/KanvasChain.json";

const RPC_URL = (import.meta.env.VITE_RPC_URL || "http://127.0.0.1:8585").replace(/\/+$/, "");
const DEFAULT_CHAIN_ID = Number(import.meta.env.VITE_DEFAULT_CHAIN_ID || 1912);
const STORAGE_DISCONNECTED = "kanvaschain_wallet_disconnected";

const KNOWN_CHAINS = {
  1912: "CointMU Local",
  31337: "Hardhat Local",
  11155111: "Sepolia",
};

export function networkLabel(chainId) {
  if (chainId === null || chainId === undefined) return "Jaringan tidak diketahui";
  if (KNOWN_CHAINS[chainId]) return `${KNOWN_CHAINS[chainId]} (${chainId})`;
  return `Jaringan ${chainId}`;
}

export function isSupportedChain(chainId) {
  return Boolean(artifact.deployments?.[String(chainId)]?.address);
}

const Web3Context = createContext(null);

export function Web3Provider({ children }) {
  const [account, setAccount] = useState("");
  const [walletChainId, setWalletChainId] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [rpcChainId, setRpcChainId] = useState(null);
  const [browserProvider, setBrowserProvider] = useState(null);
  const [contract, setContract] = useState(null);
  const [contractIssue, setContractIssue] = useState("");

  const [jsonRpcProvider] = useState(() => new JsonRpcProvider(RPC_URL));

  const deployedChainIds = useMemo(
    () => Object.keys(artifact.deployments ?? {}).map(Number).filter((id) => Number.isInteger(id)),
    [artifact.deployments]
  );

  useEffect(() => {
    let cancelled = false;
    jsonRpcProvider
      .getNetwork()
      .then((network) => {
        if (!cancelled) setRpcChainId(Number(network.chainId));
      })
      .catch(() => {
        if (!cancelled) setRpcChainId(DEFAULT_CHAIN_ID);
      });
    return () => {
      cancelled = true;
    };
  }, [jsonRpcProvider]);

  useEffect(() => {
    if (!window.ethereum?.on) return undefined;

    const handleAccountsChanged = (accounts) => {
      if (!accounts || accounts.length === 0) {
        setAccount("");
        setIsConnected(false);
        setWalletChainId(null);
        setBrowserProvider(null);
      } else {
        setAccount(accounts[0]);
        setIsConnected(true);
      }
    };

    const handleChainChanged = (chainId) => {
      const next = Number(chainId);
      setWalletChainId(next);
      if (next === 0) {
        setAccount("");
        setIsConnected(false);
        setBrowserProvider(null);
      }
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!window.ethereum) return;
      if (localStorage.getItem(STORAGE_DISCONNECTED) === "1") return;

      try {
        const accounts = await window.ethereum.request({ method: "eth_accounts" });
        if (cancelled || !accounts || accounts.length === 0) return;

        const [chainId] = await Promise.all([
          window.ethereum.request({ method: "eth_chainId" }),
        ]);
        if (cancelled) return;
        setAccount(accounts[0]);
        setWalletChainId(Number(chainId));
        setIsConnected(true);
      } catch {
        // MetaMask tertutup/terkunci; biarkan pengguna menghubungkan manual.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isConnected || !window.ethereum) {
      setBrowserProvider(null);
      return;
    }
    setBrowserProvider(new BrowserProvider(window.ethereum));
  }, [isConnected, account]);

  const activeChainId = isConnected
    ? walletChainId ?? rpcChainId ?? DEFAULT_CHAIN_ID
    : rpcChainId ?? DEFAULT_CHAIN_ID;

  useEffect(() => {
    const deployment = artifact.deployments?.[String(activeChainId)];

    if (!deployment?.address) {
      setContract(null);
      setContractIssue(
        isConnected
          ? `KanvasChain belum terdeploy di jaringan ${activeChainId}.`
          : `Belum ada alamat kontrak KanvasChain untuk jaringan ${activeChainId ?? "unknown"}.`
      );
      return;
    }

    const provider = isConnected ? browserProvider : jsonRpcProvider;
    if (!provider) return;

    setContract(new Contract(deployment.address, artifact.abi, provider));
    setContractIssue("");
  }, [activeChainId, isConnected, browserProvider, jsonRpcProvider]);

  const connect = useCallback(async () => {
    setActionError("");

    if (!window.ethereum) {
      setActionError(
        "Ekstensi wallet tidak ditemukan. Instal MetaMask, atau gunakan tab Verify Authenticity / Public Registry yang tidak memerlukan wallet."
      );
      return;
    }

    try {
      setIsConnecting(true);
      localStorage.removeItem(STORAGE_DISCONNECTED);

      const provider = new BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const [address, network] = await Promise.all([
        provider.getSigner().getAddress(),
        provider.getNetwork(),
      ]);

      setAccount(address);
      setWalletChainId(Number(network.chainId));
      setIsConnected(true);
      setBrowserProvider(provider);
    } catch (error) {
      setActionError(describeActionError(error));
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    try {
      if (window.ethereum?.request) {
        await window.ethereum.request({ method: "wallet_revokePermissions", params: [] });
      }
    } catch {
      // EIP-2255 tidak selalu didukung; state frontend tetap dibersihkan.
    }

    setAccount("");
    setIsConnected(false);
    setWalletChainId(null);
    setBrowserProvider(null);
    setActionError("");
    localStorage.setItem(STORAGE_DISCONNECTED, "1");
  }, []);

  const switchNetwork = useCallback(async (targetChainId) => {
    if (!window.ethereum) {
      setActionError("Ekstensi wallet tidak ditemukan.");
      return;
    }

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${targetChainId.toString(16)}` }],
      });
      const chainId = Number(await window.ethereum.request({ method: "eth_chainId" }));
      setWalletChainId(chainId);
      setActionError("");
    } catch (error) {
      if (error?.code === 4902) {
        setActionError(
          `Jaringan ${targetChainId} belum ada di MetaMask. Tambahkan jaringan tersebut, lalu coba lagi.`
        );
      } else {
        setActionError(describeActionError(error));
      }
    }
  }, []);

  const getWriteContract = useCallback(async () => {
    if (!window.ethereum) throw new Error("Ekstensi wallet tidak ditemukan.");
    if (!isConnected || !account) throw new Error("Hubungkan wallet terlebih dahulu.");

    const provider = new BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();
    const chainId = Number(network.chainId);

    if (chainId !== activeChainId) {
      throw new Error("Jaringan wallet berubah. Muat ulang halaman atau sambungkan ulang.");
    }

    const deployment = artifact.deployments?.[String(chainId)];
    if (!deployment?.address) {
      throw new Error(`KanvasChain belum terdeploy di jaringan ${chainId}.`);
    }

    const signer = await provider.getSigner(account);
    return new Contract(deployment.address, artifact.abi, signer);
  }, [account, activeChainId, isConnected]);

  const value = useMemo(
    () => ({
      account,
      chainId: activeChainId,
      isConnected,
      isConnecting,
      isSupported: isSupportedChain(activeChainId),
      contract,
      contractIssue,
      networkName: networkLabel(activeChainId),
      rpcChainId,
      walletChainId,
      deployedChainIds,
      actionError,
      connect,
      disconnect,
      switchNetwork,
      getWriteContract,
      clearActionError: () => setActionError(""),
    }),
    [
      account,
      activeChainId,
      isConnected,
      isConnecting,
      isSupportedChain(activeChainId),
      contract,
      contractIssue,
      rpcChainId,
      walletChainId,
      deployedChainIds,
      actionError,
      connect,
      disconnect,
      switchNetwork,
      getWriteContract,
    ]
  );

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
}

export function useWeb3() {
  const context = useContext(Web3Context);
  if (!context) throw new Error("useWeb3 harus dipakai di dalam Web3Provider.");
  return context;
}

function describeActionError(error) {
  if (error?.code === 4001) return "Koneksi wallet dibatalkan.";
  if (error?.code === -32002) return "Wallet sedang menampilkan permintaan lain. Selesaiikan dulu.";
  return error?.shortMessage || error?.message || "Gagal terhubung ke wallet.";
}