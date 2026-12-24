# KanvasChain: Sistem Proof of Existence dan Verifikasi Keaslian Karya Lukis Berbasis Blockchain

> **Mata Kuliah:** Blockchain  
> **Target Jaringan:** Hardhat Localhost (`Chain ID: 31337`) & Ethereum Sepolia Testnet (`Chain ID: 11155111`)  
> **Status Proyek:** Tahap Spesifikasi & Dokumentasi (`PRD/SRS v1.2`) — Siap Implementasi

---

## Anggota Kelompok

| No | Nama | NIM |
| :--- | :--- | :--- |
| 1 | Naufal Khalifanny A | `20230140067` |
| 2 | Fazilatun Nisa Muslimah | `20250140119` |
| 3 | Haniefull Geofary J.S | `20230140074` |
| 4 | Arif Wicaksono | `20230140019` |
| 5 | Muhammad Irsyad Rahmad M | `20230140227` |
| 6 | Andhika Prima Hutama | `20230140239` |
| 7 | Muhammad Rafi Ramadhan Kartika | `20230140138` |
| 8 | Naufal Zuhdy Rabbani | `20230140061` |

---

## Deskripsi Singkat Aplikasi

**KanvasChain** adalah aplikasi terdesentralisasi (*decentralized application* / dApp) Web3 untuk **pembuktian keberadaan (*Proof of Existence*)** dan **verifikasi keaslian (*Authenticity Verification*)** file karya seni lukis maupun karya seni visual digital.

Sistem menerapkan arsitektur *hybrid* tiga lapis agar tetap aman, transparan, dan hemat biaya gas:

1. **Client-Side SHA-256 Hashing (`Web Crypto API`):** File gambar asli di-hash secara lokal di browser (`crypto.subtle.digest('SHA-256', arrayBuffer)`) untuk menghasilkan sidik jari digital unik (`bytes32`) tanpa mengunggah file saat proses verifikasi.
2. **Penyimpanan Media Terdesentralisasi (`Pinata IPFS`):** Saat registrasi, gambar diunggah ke IPFS melalui Pinata Legacy Pinning API (`https://api.pinata.cloud/pinning/pinFileToIPFS`) untuk memperoleh `IpfsHash` (CID) sebagai arsip pratinjau yang terdesentralisasi.
3. **Pencatatan Immutable On-Chain (`KanvasChain.sol` di Ethereum):** Hash SHA-256, `ipfsCid`, metadata karya (`title`, `artistName`, `medium`, `yearCreated`), alamat wallet pendaftar (`msg.sender`), serta stempel waktu blok (`block.timestamp`) disimpan secara permanen di smart contract.

### Batasan Klaim

KanvasChain berfokus pada **pembuktian keberadaan file dan verifikasi keaslian secara *exact-byte*** — **bukan** pengelola hak cipta hukum, lisensi, ataupun royalti. Catatan di blockchain membuktikan bahwa suatu file dengan hash SHA-256 tertentu sudah ada dan didaftarkan oleh alamat wallet tertentu pada waktu blok tercatat, bukan secara otomatis membuktikan bahwa pendaftar adalah pembuat asli atau pemilik hak hukum atas karya tersebut.

---

## Daftar Fitur Utama

1. **Client-Side SHA-256 Hashing & Validasi File**
   - Mendukung format gambar `.jpg`/`.jpeg`, `.png`, dan `.webp` dengan batas ukuran maksimal `10 MB` (validasi ekstensi dan MIME type).
   - Menghitung hash SHA-256 (`bytes32`) secara deterministik di sisi browser menggunakan `window.crypto.subtle.digest` lengkap dengan pratinjau instan dan tombol salin hash.

2. **Register Artwork (Alur 2-Langkah dengan Pre-Check & Retry Aman)**
   - Area drag-and-drop gambar dengan form metadata (`Title`, `Artist Name`, `Medium`, `Year Created`) beserta validasi input.
   - *Read-only pre-check* (`verifyArtwork`) sebelum unggah agar file duplikat ditolak lebih awal tanpa mengunggah ulang ke IPFS.
   - **Step 1:** Mengunggah gambar ke Pinata IPFS dan menyimpan *cache* `ipfsCid` berdasarkan `imageHash` (sehingga jika Step 2 gagal/ditolak di MetaMask, percobaan ulang tidak mengunggah ulang file ke Pinata).
   - **Step 2:** Mencatat bukti keberadaan dan metadata ke `KanvasChain.sol` melalui tanda tangan MetaMask, dilengkapi tautan transaksi Etherscan (Sepolia) dan `ipfsCid`.

3. **Verify Authenticity (Gratis, Tanpa Upload, & Tanpa Wajib Wallet)**
   - Menghitung hash SHA-256 file secara lokal **tanpa** mengunggah gambar ke Pinata IPFS dan **tanpa** memerlukan ekstensi MetaMask maupun biaya gas.
   - Memanggil `verifyArtwork(_imageHash)` melalui *read-only provider* (`JsonRpcProvider` atau MetaMask).
   - Menampilkan status **`"Registered"`** (terdaftar sejak tanggal/waktu tertentu oleh wallet `owner`, dilengkapi perbandingan visual file lokal vs arsip IPFS dan metadata) atau **`"Not Registered"`**.

4. **Public Registry & Modal Lightbox**
   - Galeri responsif (*art-gallery card grid*) yang dapat diakses publik tanpa wajib menghubungkan wallet, menampilkan karya dengan urutan terbaru di atas.
   - Thumbnail gambar mendukung *lazy loading*, *loading skeleton*, serta rotasi otomatis ke fallback IPFS gateway (`ipfs.io`, `dweb.link`) jika gateway utama gagal.
   - Dilengkapi tombol salin hash terpotong, tanggal registrasi, serta **Modal Detail / Lightbox** untuk melihat gambar utuh, `imageHash` lengkap, `ipfsCid`, alamat `owner`, dan tautan Etherscan Sepolia.

5. **Dual-Provider Web3 & Manajemen Wallet MetaMask**
   - Menggunakan `JsonRpcProvider` fallback (`VITE_RPC_URL` & `VITE_DEFAULT_CHAIN_ID`) untuk fitur baca (*read-only*) tanpa MetaMask, dan `BrowserProvider` untuk transaksi tulis (*write*).
   - Mendukung connect/disconnect bersih (EIP-2255 `wallet_revokePermissions` + flag lokal agar tidak auto-reconnect setelah refresh), deteksi perubahan akun/jaringan (`accountsChanged`, `chainChanged`), serta tombol pintas *Switch Network*.

6. **Smart Contract `KanvasChain.sol` Teroptimasi & Multi-Network Deployment**
   - Optimasi *storage packing* (`owner`, `yearCreated`, `timestamp`), *Custom Errors* (`InvalidImageHash`, `ArtworkAlreadyRegistered`, `EmptyField`, `FieldTooLong`, `InvalidYear`), dan pencegahan duplikat hash on-chain.
   - Validasi batas panjang string (`MAX_TITLE_LENGTH`, `MAX_ARTIST_LENGTH`, `MAX_MEDIUM_LENGTH`, `MAX_CID_LENGTH`) dan rentang tahun (`1..9999`).
   - Fungsi baca `verifyArtwork`, `getAllArtworks`, serta fondasi pagination `getArtworkCount` dan `getArtworks(offset, limit)`.
   - Skrip deployment (`deploy/01_deploy.js`) mencetak alamat kontrak per jaringan;
   frontend memakai `npm run sync:contract` untuk mengganti ABI (dari artifact
   `canvaschain/artifacts/KanvasChain.json`) dan memerge `deployments[chainId]`
   ke `/frontend/src/contracts/KanvasChain.json`.

---

## Tech Stack Terkunci

| Komponen | Teknologi / Standar | Versi / Detail |
| :--- | :--- | :--- |
| **Runtime** | Node.js LTS | `22.x` LTS |
| **Smart Contract** | Solidity | `pragma solidity ^0.8.20;` (compiler `0.8.24`) |
| **Blockchain Framework & Test** | Hardhat v2 + Toolbox | `hardhat ^2.22.x`, `@nomicfoundation/hardhat-toolbox ^5.x` |
| **Jaringan Target** | Localhost & Testnet | Hardhat Localhost (`31337`) & Ethereum Sepolia (`11155111`) |
| **Frontend** | React + Vite | `react ^19.0.0`, `vite ^6.0.0` |
| **Styling** | Tailwind CSS | `tailwindcss ^4.0.0` (`@tailwindcss/vite`) — Dark gallery & aksen gold/amber |
| **Web3 Client** | Ethers.js | `ethers ^6.13.x` (`JsonRpcProvider`, `BrowserProvider`, `Contract`) |
| **Hashing Engine** | Web Crypto API | `window.crypto.subtle.digest('SHA-256', arrayBuffer)` |
| **IPFS Storage** | Pinata Legacy Pinning API | `POST https://api.pinata.cloud/pinning/pinFileToIPFS` |

---

## Struktur Repository & Dokumentasi

### Isi Repository Saat Ini

```text
ProjectAkhirBC/
├── docs/
│   ├── PRD_SRS_KanvasChain_v1.2.md   # Spesifikasi PRD & SRS terbaru (v1.2)
│   └── PRD_SRS_KanvasChain.pdf       # Versi PDF dokumen PRD & SRS
└── README.md                         # Dokumentasi utama repository (file ini)
```

- [PRD & SRS KanvasChain v1.2 (Markdown)](./docs/PRD_SRS_KanvasChain_v1.2.md) — Dokumen acuan spesifikasi lengkap (arsitektur, diagram alur, `FR-01` s.d. `FR-07`, `NFR-01` s.d. `NFR-05`, spesifikasi smart contract, risiko, dan test plan).
- [PRD & SRS KanvasChain (PDF)](./docs/PRD_SRS_KanvasChain.pdf) — Versi cetak/presentasi dokumen PRD & SRS.

### Struktur Monorepo Target (Tahap Implementasi)

```text
ProjectAkhirBC/
├── contracts/                        # Hardhat v2, KanvasChain.sol, scripts/deploy.js, unit tests
├── frontend/                         # React 19 + Vite 6 + Tailwind v4 + Ethers.js v6 + Pinata IPFS
├── docs/                             # Dokumentasi PRD & SRS
└── README.md
```

---

## Frontend (implementasi)

Aplikasi web KanvasChain berada di `canvaschain/frontend/` (React 19 + Vite 6 + Tailwind v4 + Ethers v6), dengan workspace Hardhat di `canvaschain/`. Panduan singkat:

```bash
cd canvaschain/frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Isi `VITE_RPC_URL`, `VITE_DEFAULT_CHAIN_ID`, dan `VITE_PINATA_JWT` pada `.env`.
Frontend membaca ABI/alamat dari `src/contracts/KanvasChain.json`. Skrip deploy
mencetak alamat kontrak; setelah deploy jalankan
`npm run sync:contract -- 0xALAMAT 1912` (atau chain id lain) untuk mengganti ABI
dan menambahkan entri deployment tanpa menimpa jaringan lain. Lihat
`canvaschain/frontend/README.md` untuk detail, batas klaim, dan troubleshooting.

Catatan: `src/contracts/KanvasChain.json` memuat ABI kontrak yang sudah
kompilasi, dengan `deployments` kosong. Alamat uji lokal tidak dikomit; isi
setelah kontrak benar-benar terdeploy di jaringan itu.

## Roadmap Implementasi

1. **Fase 1 — Inisialisasi `/contracts` & Smart Contract:** Setup Hardhat v2 (`0.8.24`), implementasi `KanvasChain.sol`, dan pengujian unit test (`TC-SC-01` s.d. `TC-SC-07`).
2. **Fase 2 — Deployment Multi-Network:** Deploy dengan `deploy/01_deploy.js`
   (mencetak alamat), lalu sinkronkan frontend lewat `npm run sync:contract`
   (ABI + `deployments[chainId]`) untuk jaringan yang dipakai.
3. **Fase 3 — Inisialisasi `/frontend` & Integrasi Inti:** Setup React 19 + Vite 6 + Tailwind v4, `Web3Context` dual-provider, helper hashing SHA-256, `src/utils/pinata.js`, 3 halaman utama (**Register Artwork**, **Verify Authenticity**, **Public Registry**), serta modal lightbox.
4. **Fase 4 — Pengujian E2E & Panduan Operasional:** Pengujian seluruh skenario `TC-FE-01` s.d. `TC-FE-08` di jaringan lokal/Sepolia dan pembaruan panduan instalasi, konfigurasi `.env`, serta *troubleshooting* di `README.md`.
