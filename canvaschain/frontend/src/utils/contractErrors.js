const FIELD_LABELS = {
  ipfsCid: "CID IPFS",
  title: "Judul",
  artistName: "Nama seniman",
  medium: "Medium",
};

export function describeContractError(error) {
  const text = [
    error?.shortMessage,
    error?.reason,
    error?.message,
    error?.data?.message,
    error?.error?.message,
  ]
    .filter(Boolean)
    .join(" ");

  if (
    error?.code === 4001 ||
    error?.code === "ACTION_REJECTED" ||
    /user rejected|action rejected/i.test(text)
  ) {
    return "Transaksi ditolak di wallet. Anda bisa mencoba lagi.";
  }

  if (/ArtworkAlreadyRegistered/.test(text)) {
    return "Karya ini sudah terdaftar di KanvasChain. Pendaftaran duplikat diblokir.";
  }

  if (/InvalidImageHash/.test(text)) {
    return "Hash gambar tidak valid.";
  }

  if (/EmptyField/.test(text)) {
    const match = text.match(/EmptyField\("([^"]+)"\)/);
    const field = match ? FIELD_LABELS[match[1]] ?? match[1] : "satu field";
    return `Field wajib kosong: ${field}.`;
  }

  if (/FieldTooLong/.test(text)) {
    const match = text.match(/FieldTooLong\("([^"]+)"\s*,\s*(\d+)\)/);
    const field = match ? FIELD_LABELS[match[1]] ?? match[1] : "Field";
    return `${field} terlalu panjang (maksimal ${match?.[2] ?? "?"} byte).`;
  }

  if (/InvalidYear/.test(text)) {
    return "Tahun dibuat tidak valid (1–9999).";
  }

  return text || "Transaksi gagal. Coba lagi.";
}