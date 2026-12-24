export const MAX_FILE_SIZE = 10 * 1024 * 1024;

const EXTENSION_MIME = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export function getFileExtension(fileName) {
  const dot = fileName.lastIndexOf(".");
  return dot === -1 ? "" : fileName.slice(dot + 1).toLowerCase();
}

export function validateImageFile(file) {
  if (!file) return { ok: false, error: "Tidak ada file yang dipilih." };

  const extension = getFileExtension(file.name);
  if (!Object.prototype.hasOwnProperty.call(EXTENSION_MIME, extension)) {
    return {
      ok: false,
      error: `Format "${file.name}" tidak didukung. Gunakan .jpg, .jpeg, .png, atau .webp.`,
    };
  }

  if (file.size === 0) return { ok: false, error: "File kosong." };

  if (file.size > MAX_FILE_SIZE) {
    return {
      ok: false,
      error: `Ukuran file ${(file.size / 1024 / 1024).toFixed(2)} MB melebihi batas 10 MB.`,
    };
  }

  const expectedMime = EXTENSION_MIME[extension];
  const typeMatches = !file.type || file.type === expectedMime || file.type === "image/jpg";
  if (!typeMatches) {
    return {
      ok: false,
      error: `Tipe MIME file ("${file.type}") tidak cocok dengan ekstensi .${extension}. Pastikan file benar-benar gambar.`,
    };
  }

  return { ok: true, error: "" };
}

export async function sha256Hex(file) {
  if (!window.crypto?.subtle) {
    throw new Error(
      "Web Crypto API tidak tersedia. Hashing SHA-256 butuh https:// atau http://localhost."
    );
  }

  const buffer = await file.arrayBuffer();
  const digest = await window.crypto.subtle.digest("SHA-256", buffer);
  const hex = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return `0x${hex}`;
}

export function byteLength(value) {
  return new TextEncoder().encode(value).length;
}