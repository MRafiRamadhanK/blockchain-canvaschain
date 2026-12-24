export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** index;
  return `${value.toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

export function formatTimestamp(timestamp) {
  const value = Number(timestamp);
  if (!Number.isFinite(value) || value <= 0) return "—";
  return new Date(value * 1000).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function truncateHash(hash, head = 6, tail = 4) {
  if (!hash) return "—";
  const hex = hash.startsWith("0x") ? hash.slice(2) : hash;
  return `0x${hex.slice(0, head)}...${hex.slice(-tail)}`;
}

export function truncateAddress(address, head = 4, tail = 4) {
  if (!address) return "—";
  return `${address.slice(0, 2 + head)}...${address.slice(-tail)}`;
}

export function explorerTxUrl(txHash, chainId) {
  if (chainId === 11155111) return `https://sepolia.etherscan.io/tx/${txHash}`;
  return null;
}

export function explorerAddressUrl(address, chainId) {
  if (chainId === 11155111) return `https://sepolia.etherscan.io/address/${address}`;
  return null;
}