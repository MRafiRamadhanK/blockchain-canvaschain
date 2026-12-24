const PINATA_ENDPOINT = "https://api.pinata.cloud/pinning/pinFileToIPFS";

const PRIMARY_GATEWAY = (
  import.meta.env.VITE_PINATA_GATEWAY ||
  "https://gateway.pinata.cloud/ipfs/"
).replace(/\/?\/$/, "/");

const FALLBACK_GATEWAYS = (import.meta.env.VITE_IPFS_FALLBACK_GATEWAYS ||
  "https://ipfs.io/ipfs/,https://dweb.link/ipfs/")
  .split(",")
  .map((gateway) => gateway.trim().replace(/\/?\/$/, "/"))
  .filter(Boolean);

function withCid(gateway, cid) {
  return `${gateway}${cid}`;
}

export function getIpfsUrls(cid) {
  if (!cid) return [];
  const gateways = [PRIMARY_GATEWAY, ...FALLBACK_GATEWAYS];
  const unique = [...new Set(gateways)];
  return unique.map((gateway) => withCid(gateway, cid));
}

export function getIpfsPrimaryUrl(cid) {
  return getIpfsUrls(cid)[0] || "";
}

export async function uploadToPinata(file) {
  const jwt = import.meta.env.VITE_PINATA_JWT;
  if (!jwt) {
    throw new Error(
      "VITE_PINATA_JWT belum dikonfigurasi. Isi frontend/.env, lalu jalankan ulang dev server."
    );
  }

  const formData = new FormData();
  formData.append("file", file, file.name);

  let response;
  try {
    response = await fetch(PINATA_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${jwt}` },
      body: formData,
    });
  } catch {
    throw new Error("Koneksi ke Pinata gagal. Periksa internet dan coba lagi.");
  }

  if (!response.ok) {
    let detail = "";
    try {
      const payload = await response.json();
      detail = payload?.error?.message || payload?.message || JSON.stringify(payload).slice(0, 300);
    } catch {
      try {
        detail = (await response.text()).slice(0, 300);
      } catch {
        detail = "";
      }
    }

    if (response.status === 401 || response.status === 403) {
      throw new Error(
        `Pinata menolak autentikasi (${response.status}). JWT belum disetel, sudah kedaluwarsa, atau tidak punya izin pinFileToIPFS. ${detail}`
      );
    }
    if (response.status === 429) {
      throw new Error("Pinata rate limit (429). Tunggu sebentar, lalu coba lagi.");
    }
    throw new Error(`Upload IPFS gagal (${response.status})${detail ? `: ${detail}` : ""}.`);
  }

  const payload = await response.json();
  const cid = payload?.IpfsHash || payload?.ipfs_hash || payload?.data?.cid;
  if (!cid) throw new Error("Respons Pinata tidak berisi IpfsHash (CID).");
  return cid;
}