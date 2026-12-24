import { networkLabel, useWeb3 } from "../context/Web3Context";
import { truncateAddress } from "../utils/format";
import {
  DisconnectIcon,
  WalletIcon,
} from "./Icons";

const TABS = [
  { id: "register", label: "Register Artwork" },
  { id: "verify", label: "Verify Authenticity" },
  { id: "registry", label: "Public Registry" },
];

export default function Header({ activeTab, onNavigate }) {
  const {
    account,
    chainId,
    isConnected,
    isConnecting,
    isSupported,
    networkName,
    deployedChainIds,
    actionError,
    connect,
    disconnect,
    switchNetwork,
    clearActionError,
  } = useWeb3();

  const suggestedNetworks = (deployedChainIds ?? []).filter((id) => id !== chainId).slice(0, 4);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <button
            type="button"
            onClick={() => onNavigate("register")}
            className="flex items-center gap-3 text-left"
            aria-label="KanvasChain home"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold font-display text-xl font-bold text-canvas">
              K
            </span>
            <span>
              <span className="block font-display text-xl leading-tight text-ivory">
                KanvasChain
              </span>
              <span className="block text-[10px] uppercase tracking-[0.2em] text-muted">
                Proof of Existence
              </span>
            </span>
          </button>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-full border border-line bg-surface/60 px-3 py-1.5 sm:flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  isConnected && !isSupported
                    ? "bg-amber-400"
                    : isConnected
                      ? "bg-emerald-400"
                      : "bg-muted"
                }`}
              />
              <span className="text-xs text-muted">{networkName}</span>
            </div>

            {isConnected ? (
              <div className="flex items-center gap-2">
                <span className="hidden font-mono text-xs text-muted md:inline">
                  {truncateAddress(account)}
                </span>
                <button
                  type="button"
                  onClick={disconnect}
                  className="ghost-btn !px-2.5 !py-2"
                  aria-label="Disconnect wallet"
                  title="Disconnect wallet"
                >
                  <DisconnectIcon />
                </button>
              </div>
            ) : (
              <button type="button" onClick={connect} disabled={isConnecting} className="gold-btn !px-3 !py-2 text-xs">
                <WalletIcon />
                {isConnecting ? "Menghubungkan..." : "Connect Wallet"}
              </button>
            )}
          </div>
        </div>

        <nav className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-1" aria-label="Navigasi utama">
          {TABS.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm transition ${
                  active ? "bg-surface-2 text-ivory" : "text-muted hover:text-ivory"
                }`}
              >
                {tab.label}
                {active && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-gold align-middle" />}
              </button>
            );
          })}
          {!isConnected && (
            <span className="ml-auto hidden items-center gap-1.5 text-[11px] text-muted sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald/70" />
              Read-only mode tanpa wallet
            </span>
          )}
        </nav>
      </div>

      {actionError && (
        <div className="border-t border-red-500/20 bg-red-500/10 px-4 py-2 text-xs text-red-bright">
          <div className="mx-auto flex max-w-6xl items-start justify-between gap-3">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={clearActionError}
              className="shrink-0 text-red-bright/80 hover:text-red-bright"
              aria-label="Tutup pesan"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {isConnected && !isSupported && (
        <div className="border-t border-amber-400/20 bg-amber-400/10 px-4 py-2 text-xs text-amber-200">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <span>
              {deployedChainIds.length === 0
                ? "KanvasChain belum ada di jaringan ini dan belum ada deployment yang disinkronkan."
                : `Wallet terhubung ke jaringan yang belum didukung KanvasChain (${chainId}).`}
            </span>
            {deployedChainIds.length === 0 ? (
              <span>Deploy kontrak, lalu jalankan npm run sync:contract -- 0xADDRESS [CHAIN_ID].</span>
            ) : (
              <div className="flex gap-2">
                {suggestedNetworks.map((id) => (
                  <button key={id} type="button" onClick={() => switchNetwork(id)} className="rounded-lg border border-amber-400/30 px-2 py-1 hover:bg-amber-400/10">
                    {networkLabel(id)} ({id})
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}