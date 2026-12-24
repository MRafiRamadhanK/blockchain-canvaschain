# KanvasChain Frontend

Tampilan web KanvasChain — proof of existence dan verifikasi
keaslian karya seni berbasis blockchain. Dibangun dengan React 19, Vite 6, Tailwind
CSS v4, dan Ethers.js v6 sesuai spesifikasi PRD/SRS v1.2.

Frontend ini **tanpa backend sendiri**. Semua baca dilakukan lewat JSON-RPC
(`JsonRpcProvider`), dan registrasi memakai transaksi bertanda tangan MetaMask
(`BrowserProvider`). Media gambar disimpan di IPFS via Pinata Legacy Pinning API.

## Requirements

- Node.js 22.x LTS
- npm 10+
- Berjalan di `https://` atau `http://localhost` / `http://127.0.0.1` agar
  `window.crypto.subtle` tersedia.

## Menjalankan

```bash
cd canvaschain/frontend
npm install
copy .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

Buka `http://localhost:5173`.

Konfigurasi `.env`:

| Variabel | Fungsi |
| :--- | :--- |
| `VITE_RPC_URL` | RPC read-only. Default CointMU lokal `http://127.0.0.1:8585`. |
| `VITE_DEFAULT_CHAIN_ID` | Chain id saat wallet belum terhubung (default `1912`, Hardhat `31337`, Sepolia `11155111`). |
| `VITE_PINATA_JWT` | JWT scoped Pinata dengan izin `pinFileToIPFS`. Sisakan kosong hanya jika tidak akan mendaftar karya. |
| `VITE_PINATA_GATEWAY` | Gateway IPFS prioritas (default `https://gateway.pinata.cloud/ipfs/`). |
| `VITE_IPFS_FALLBACK_GATEWAYS` | Gateway cadangan, dipisah koma. |

Jalankan production build:

```bash
npm run build
npm run preview
```

## Kontrak & alamat jaringan

Frontend membaca `src/contracts/KanvasChain.json` dengan struktur:

```json
{
  "contractName": "KanvasChain",
  "abi": [],
  "deployments": {
    "31337": { "address": "0x...", "networkName": "localhost", "deployedAt": "..." },
    "11155111": { "address": "0x...", "networkName": "sepolia", "deployedAt": "..." }
  }
}
```

Setelah deploy, alamat kontrak dicetak oleh skrip deploy. Simpan/ambil alamat itu, lalu sinkronkan ke file frontend:

```bash
cd canvaschain/frontend
npm run sync:contract -- 0xALAMAT_KONTRAK 1912
# atau: npm run sync:contract -- --address 0xALAMAT_KONTRAK --chain-id 1912
```

Skrip ini mengganti ABI dengan `canvaschain/artifacts/KanvasChain.json`
(hasilkan `cmu compile`) dan menambah/memerge `deployments["1912"]` tanpa
menimpa entri jaringan lain. Jalankan `cmu compile` dulu kalau artifact belum
ada. Skrip deploy di repo saat ini hanya mencetak alamat, jadi ikuti langkah
sinkron ini setelah deploy.

File `src/contracts/KanvasChain.json` di repo memuat ABI kontrak yang sudah
kompilasi, dengan `deployments` kosong. Alamat jaringan uji lokal sengaja
tidak dikomit; isi hanya setelah kontrak benar-benar terdeploy di jaringan
itu. Jangan menimpa entri jaringan lain.

Alur baca (Verify Authenticity dan Public Registry) memakai `VITE_RPC_URL` dan
tidak memerlukan MetaMask. Alur tulis memerlukan wallet terhubung ke jaringan yang
punya alamat kontrak.

## Fitur sesuai PRD

- **Register Artwork (FR-04):** drag-and-drop, validasi ekstensi/MIME, batas 10 MB,
  SHA-256 client-side, form metadata, pre-check duplikat, upload Pinata dengan
  cache `ipfsCid` per hash (retry Step 2 tidak mengunggah ulang), transaksi
  `registerArtwork`, konfirmasi dengan `txHash`, CID, block, dan owner.
- **Verify Authenticity (FR-05):** hash lokal, `verifyArtwork` read-only, badge
  `Registered` / `Not Registered`, metadata, owner, perbandingan gambar lokal vs
  IPFS, disclaimer batas klaim.
- **Public Registry (FR-06):** `getAllArtworks` terbalik (terbaru di atas), kartu
  responsif, fallback gateway IPFS, modal lightbox (Esc / klik backdrop), salin hash.
- **Wallet & jaringan (FR-01):** `JsonRpcProvider` read-only, `BrowserProvider`
  untuk write, disconnect dengan `wallet_revokePermissions` + flag localStorage,
  handling `accountsChanged`/`chainChanged`, banner jaringan tidak didukung dan
  tombol switch.
- **Umum:** desain dark gallery (#0B0B0F / #14141B / #262633) dengan aksen gold,
  kontras teks gelap di tombol gold, responsif mobile–desktop.

## Catatan & batas klaim

- File yang diunggah ke IPFS adalah **file asli resolusi penuh** dan bersifat publik.
  Tampilkan peringatan ini kepada pengguna sebelum upload (sudah ada di UI).
- Verifikasi bersifat *exact-byte*. Kompresi ulang/resize/crop menghasilkan hash
  berbeda.
- `VITE_PINATA_JWT` ada di bundle client; untuk demo/kuliah gunakan JWT scoped
  dan kuota terbatas. Untuk produksi, pindahkan pinning ke backend proxy.
- Status `Registered` bukan bukti kepemilikan hak cipta, lisensi, atau royalti.

## Troubleshooting singkat

- **Web Crypto API tidak tersedia:** buka via `http://localhost` atau `https`.
- **Pinata 401/403:** JWT kosong/kedaluwarsa/tidak punya scope `pinFileToIPFS`.
- **Pinata 429:** tunggu sebentar; trial tidak diulang otomatis.
- **Gambar tidak dimuat:** gateway utama/down; `ArtworkImage` otomatis ke fallback,
  lalu placeholder. Cek `VITE_PINATA_GATEWAY`.
- **Transaksi gagal nonce setelah `hardhat node` restart:** node lokal di-reset;
  deploy ulang kontrak, bersihkan activity tab MetaMask, dan sesuaikan nonce.
- **Kontrak belum siap:** pastikan chain terhubung (1912/CointMU, 31337/11155111) dan
  `deployments` memuat chain id tersebut. Kalau kosong, deploy lalu
  `npm run sync:contract -- 0xADDRESS [CHAIN_ID]`.