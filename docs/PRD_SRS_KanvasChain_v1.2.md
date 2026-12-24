# Product Requirements Document (PRD) & Software Requirements Specification (SRS) — KanvasChain: Sistem Proof of Existence dan Verifikasi Keaslian Karya Lukis Berbasis Blockchain

| Atribut Dokumen | Detail |
| :--- | :--- |
| **Judul Project** | **KanvasChain: Sistem Proof of Existence dan Verifikasi Keaslian Karya Lukis Berbasis Blockchain** |
| **Nama Produk** | **KanvasChain** — Proof of Existence & Artwork Authenticity Verification dApp |
| **Mata Kuliah** | Blockchain |
| **Versi Dokumen** | `1.2` — Revised MVP Specification (Revisi dari `v1.1`) |
| **Tanggal** | `2026-12-15` |
| **Status** | `Ready for Implementation` |
| **Target Jaringan** | Hardhat Localhost (`Chain ID: 31337`) & Ethereum Sepolia Testnet (`Chain ID: 11155111`) |
| **Tech Stack Terkunci** | Node.js `22.x` LTS, Solidity `^0.8.20` (`0.8.24`), Hardhat `v2` (`^2.22.x`), React `19.x` (Vite `6.x`), Tailwind CSS `v4`, Ethers.js `v6`, Web Crypto API, Pinata Legacy Pinning API (`pinFileToIPFS`) |

### Tim Penyusun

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

### Ringkasan Perubahan dari v1.1 ke v1.2

| Area | Perbaikan pada v1.2 |
| :--- | :--- |
| **Judul & Positioning** | Judul project diubah menjadi **"KanvasChain: Sistem Proof of Existence dan Verifikasi Keaslian Karya Lukis Berbasis Blockchain"**. Fokus produk dipertegas pada **pembuktian keberadaan file dan verifikasi keasliannya oleh publik**, bukan pada pengelolaan hak cipta, lisensi, atau royalti. Ditambahkan bagian **1.7 Klaim Sistem & Batasan Klaim**. |
| **Status Verifikasi yang Akurat** | Badge `"Verified Original"` diganti menjadi **`"Registered"`** beserta keterangan *"Terdaftar sejak <tanggal> oleh <owner>"* dan disclaimer bahwa status ini bukan bukti hukum kepemilikan hak cipta. |
| **Risiko Keamanan Baru** | Menambahkan risiko **front-running** transaksi di mempool, **pendaftar pertama belum tentu pembuat asli** (`artistName` diisi bebas), dan **file asli bersifat publik di IPFS** ke Matriks Risiko. Pola *commit-reveal* dan sertifikat QR ditambahkan ke Future Roadmap. |
| **Lingkungan & Dokumen** | Node.js dinaikkan ke `22.x` LTS (Node.js 20 sudah *end-of-life* sejak April 2026), perintah inisialisasi Vite dikunci ke versi mayor `6`, dan struktur folder `docs/` disesuaikan dengan isi repository. |

### Ringkasan Perubahan dari v1.0 ke v1.1

| Area | Perbaikan pada v1.1 |
| :--- | :--- |
| **Read-Only Tanpa Wallet** | Menambahkan `JsonRpcProvider` fallback (`VITE_RPC_URL` & `VITE_DEFAULT_CHAIN_ID`) agar **Verify Authenticity** dan **Public Registry** bekerja 100% tanpa ekstensi MetaMask. |
| **Multi-Network Deployment** | Mengubah format `KanvasChain.json` menjadi pemetaan per `chainId` (`deployments`) dengan mekanisme *merge* di `deploy.js` agar deploy `localhost` dan `sepolia` tidak saling menimpa. |
| **Smart Contract Hardening** | Menambahkan *storage packing* (`address` + `uint16` + `uint64`), Solidity Custom Errors, validasi batas panjang string (`maxLength`) & rentang `yearCreated`, kelengkapan field event `ArtworkRegistered`, serta helper `getArtworkCount()` & `getArtworks(offset, limit)`. |
| **Integritas Hash vs CID** | Menambahkan risiko ketidakcocokan `imageHash` vs `ipfsCid` ke Matriks Risiko serta pratinjau berdampingan + verifikasi opsional blob gateway pada **Verify Authenticity**. |
| **Pinata & Retry UX** | Mengunci spesifikasi Pinata Legacy API (`pinFileToIPFS`), merekomendasikan Dedicated Gateway + fallback gateway, dan menambahkan caching `ipfsCid` di state komponen agar retry Step 2 tidak mengunggah ulang ke Pinata. |
| **UI/UX, Aksesibilitas & Versi** | Mengunci versi mayor seluruh stack, memperbaiki aturan kontras WCAG AA tombol gold (teks gelap `#0B0B0F`), memperjelas mekanisme `Disconnect` (EIP-2255 + flag lokal), urutan galeri terbaru-di-atas, modal lightbox, link Etherscan Sepolia, serta memperluas Test Plan. |

---

## Ringkasan Eksekutif

**KanvasChain** adalah aplikasi terdesentralisasi (*decentralized application* / dApp) Web3 yang dirancang khusus untuk **pembuktian keberadaan (*Proof of Existence*)** dan **verifikasi keaslian (*Authenticity Verification*)** file karya seni lukisan dan karya seni visual digital. Sistem mencatat bahwa sebuah file karya **sudah ada dan didaftarkan oleh wallet tertentu pada waktu tertentu**, lalu memungkinkan **siapa pun** memeriksa keaslian file tersebut secara gratis tanpa wallet. Sistem ini menggabungkan arsitektur *hybrid*:

1. **Client-Side Cryptographic Hashing:** File gambar asli di-hash secara lokal di browser menggunakan `crypto.subtle.digest('SHA-256', arrayBuffer)` untuk menghasilkan sidik jari digital unik (`bytes32`) tanpa membocorkan atau mengunggah file saat proses verifikasi.
2. **Off-Chain Decentralized Storage (IPFS via Pinata):** File gambar diunggah ke jaringan IPFS melalui Pinata Legacy Pinning REST API (`https://api.pinata.cloud/pinning/pinFileToIPFS`) saat registrasi untuk memperoleh `IpfsHash` (CID) sebagai media pratinjau (*preview*) yang terdesentralisasi.
3. **On-Chain Immutable Registry (Ethereum Smart Contract):** Hash SHA-256, `ipfsCid`, metadata karya, alamat wallet pendaftar (`msg.sender`), dan stempel waktu blok (`block.timestamp`) dicatat secara permanen dan tahan manipulasi di dalam smart contract `KanvasChain.sol`.

Dokumen ini menyatukan **PRD** (fokus pada masalah, pengguna, nilai bisnis, dan ruang lingkup) serta **SRS** (mengacu pada standar IEEE 830 / ISO/IEC/IEEE 29148 untuk spesifikasi arsitektur, kebutuhan fungsional, kontrak pintar, antarmuka, kebutuhan non-fungsional, risiko, dan rencana pengujian).

---

# BAGIAN I — PRODUCT REQUIREMENTS DOCUMENT (PRD)

## 1.1 Latar Belakang & Pernyataan Masalah (Problem Statement)

Seniman lukis tradisional (yang mendigitalisasi karyanya) maupun seniman lukis digital menghadapi tiga tantangan utama terkait perlindungan karya:

1. **Risiko Plagiarisme & Klaim Kepemilikan Sepihak:** Karya seni yang dipublikasikan secara daring mudah diduplikasi dan diklaim ulang oleh pihak lain tanpa bukti kriptografis yang kuat mengenai siapa yang pertama kali memiliki file asli tersebut pada waktu tertentu.
2. **Verifikasi Keaslian yang Sulit Dilakukan Publik:** Kolektor, galeri, atau kurator umumnya harus bergantung pada pernyataan seniman atau pihak ketiga terpusat untuk memastikan sebuah file karya adalah file asli. Pencatatan konvensional juga membutuhkan proses administratif yang memakan waktu dan bergantung pada otoritas terpusat (*single point of failure*), sehingga tidak praktis untuk sekadar membuktikan bahwa suatu file sudah ada pada waktu tertentu.
3. **Keterbatasan Biaya Penyimpanan On-Chain:** Menyimpan file gambar beresolusi tinggi langsung di jaringan Ethereum sangat tidak ekonomis (*gas fee* sangat mahal). Oleh karena itu, diperlukan mekanisme yang menyimpan **bukti kriptografis (hash SHA-256)** secara *on-chain* dan **media gambar** secara *off-chain* terdesentralisasi (IPFS).

## 1.2 Visi Produk & Solusi yang Diusulkan

**Visi Produk:** Menyediakan platform galeri dan registri Web3 yang minimalis, cepat, dan transparan bagi seniman untuk mencatat bukti eksistensi karya lukis mereka di blockchain dalam hitungan detik, serta memungkinkan siapa pun memverifikasi keaslian file lukisan secara mandiri tanpa biaya gas dan tanpa perlu memasang wallet.

**Solusi Teknis Inti:**
- **Proof of Existence yang Deterministik:** Setiap file karya menghasilkan hash SHA-256 sepanjang 32 byte (`bytes32`) secara lokal di browser. Smart contract menolak registrasi jika hash tersebut sudah terdaftar sebelumnya.
- **Alur Registrasi 2-Langkah dengan Pre-Check & Retry Aman:** Frontend mengecek duplikat terlebih dahulu secara *read-only*, mengunggah media ke Pinata IPFS untuk mendapatkan `ipfsCid` (yang di-cache di state selama file tidak berubah), lalu mencatat hash + `ipfsCid` + metadata ke `KanvasChain.sol`.
- **Verifikasi Tanpa Upload, Tanpa Gas, & Tanpa Wallet:** Pada tab **Verify Authenticity**, pengguna cukup men-*drag-and-drop* file gambar untuk dihitung hash-nya di browser dan mencocokkannya dengan state smart contract melalui `JsonRpcProvider` (atau MetaMask jika terhubung) secara *read-only* (`verifyArtwork`).

## 1.3 Target Pengguna & Persona

| Persona | Peran | Tujuan Utama | Kebutuhan Kunci |
| :--- | :--- | :--- | :--- |
| **Seniman / Pelukis** (*Artist / Creator*) | Pembuat & pendaftar karya | Membuktikan bahwa file karyanya sudah ada dan tercatat atas wallet miliknya pada waktu tertentu (*timestamped proof of existence*). | Antarmuka unggah yang mudah, transparansi hash SHA-256, status transaksi Web3 yang jelas, retry aman tanpa upload ulang. |
| **Kolektor / Galeri / Kurator** (*Collector / Verifier*) | Pembeli atau penilai keaslian | Memastikan file lukisan digital atau hasil scan resmi cocok dengan catatan asli di blockchain. | Verifikasi instan **tanpa perlu memasang/menghubungkan wallet**, tampilan status `"Registered"` (terdaftar sejak kapan dan oleh wallet siapa) beserta perbandingan gambar lokal vs IPFS dan metadata. |
| **Publik / Auditor** (*Public Registry Viewer*) | Pengunjung & pemerhati seni | Menjelajahi katalog karya yang telah terdaftar secara terbuka dan transparan. | Galeri visual responsif (*card grid*) yang langsung dapat dibuka tanpa wallet, urutan terbaru di atas, modal pratinjau penuh, dan tautan verifikasi explorer. |

## 1.4 User Stories & Kriteria Penerimaan Ringkas

| ID | Sebagai... | Saya ingin... | Agar... | Kriteria Penerimaan Ringkas |
| :--- | :--- | :--- | :--- | :--- |
| **US-01** | Seniman | Menghubungkan dan memutuskan wallet MetaMask saya | Saya dapat menandatangani transaksi registrasi menggunakan identitas blockchain saya. | Alamat wallet (terpotong) dan jaringan aktif tampil di header; tombol disconnect memutus state dan tidak auto-reconnect setelah refresh. |
| **US-02** | Seniman | Mengunggah gambar lukisan dan melihat pratinjau serta hash SHA-256 secara real-time | Saya yakin file yang benar telah dipilih sebelum dikirim ke IPFS dan blockchain. | Drag-and-drop menerima `.jpg`/`.jpeg`, `.png`, `.webp` (`<= 10 MB`); hash 64-karakter hex (`0x...`) muncul otomatis. |
| **US-03** | Seniman | Mendaftarkan karya dengan judul, nama seniman, medium, dan tahun pembuatan dalam alur 2-langkah | File tersimpan di Pinata IPFS dan bukti keberadaannya (hash + waktu + wallet pendaftar) tercatat permanen di Ethereum. | Step 1 mengembalikan `ipfsCid` (di-cache untuk retry); Step 2 mengeksekusi `registerArtwork` dan menampilkan konfirmasi sukses beserta tautan `txHash` & `ipfsCid`. |
| **US-04** | Seniman / Sistem | Sistem menolak pendaftaran jika file yang sama persis sudah pernah terdaftar | Tidak ada catatan ganda atas file yang sama dan tidak ada upload sia-sia ke IPFS. | Pre-check menolak sebelum upload IPFS; smart contract tetap melakukan *revert* (`ArtworkAlreadyRegistered`) untuk `_imageHash` yang sudah ada. |
| **US-05** | Kolektor / Kurator | Memverifikasi keaslian file gambar tanpa mengunggahnya ke IPFS, tanpa membayar gas, dan tanpa MetaMask | Privasi file terjaga dan proses pengecekan berlangsung instan, gratis, serta terbuka untuk semua browser. | Tab **Verify Authenticity** menghitung SHA-256 lokal, memanggil `verifyArtwork` via provider read-only, dan menampilkan `"Registered"` (plus waktu registrasi, `owner`, dan perbandingan pratinjau lokal vs IPFS) atau `"Not Registered"`. |
| **US-06** | Publik | Melihat seluruh daftar karya yang telah terdaftar dalam tampilan galeri dan membuka detail penuhnya | Saya dapat meninjau rekam jejak karya secara terbuka bahkan tanpa memasang wallet. | Tab **Public Registry** memuat karya terbaru di atas via provider read-only, merender grid kartu, dan menyediakan modal detail/lightbox. |

## 1.5 Ruang Lingkup Produk (Scope & Out-of-Scope)

### In-Scope (MVP v1.2)
- Struktur monorepo terpisah: `/contracts` (Hardhat v2 + Solidity `0.8.24`) dan `/frontend` (React 19 + Vite 6 + Tailwind CSS v4 + Ethers.js v6).
- Konfigurasi jaringan Hardhat lokal (`localhost`, `31337`) dan Ethereum Sepolia testnet (`sepolia`, `11155111`).
- Smart contract `KanvasChain.sol` dengan struct `Artwork` teroptimasi (*storage packing*), Custom Errors, validasi panjang string & rentang tahun, mapping `artworks`, array `artworkHashes`, event `ArtworkRegistered` lengkap, serta fungsi `registerArtwork`, `verifyArtwork`, `getAllArtworks`, `getArtworkCount`, dan `getArtworks(offset, limit)`.
- Skrip deployment `contracts/scripts/deploy.js` yang mengekspor ABI dan melakukan *merge* alamat kontrak per `chainId` ke `/frontend/src/contracts/KanvasChain.json`.
- Dual-provider Ethers.js v6 di frontend: `JsonRpcProvider` fallback untuk akses *read-only* tanpa wallet dan `BrowserProvider` untuk transaksi bertanda tangan.
- Integrasi Pinata IPFS client-side melalui `src/utils/pinata.js` (Legacy Pinning API `pinFileToIPFS`) dengan dukungan Dedicated Gateway dan fallback gateway.
- Tiga tab/halaman utama: **Register Artwork**, **Verify Authenticity**, dan **Public Registry** (dilengkapi modal detail/lightbox dan tautan Etherscan Sepolia).
- Unit test Hardhat komprehensif untuk seluruh fungsi, validasi, custom errors, dan pagination.
- Dokumentasi konfigurasi, *troubleshooting* nonce Hardhat, dan panduan menjalankan proyek di `README.md`.

### Out-of-Scope (Future Roadmap)
- **Manajemen hak cipta** (lisensi, izin penggunaan, pengalihan hak) dan **sistem royalti** dalam bentuk apa pun. KanvasChain tidak mengelola hak maupun aliran dana; fokusnya hanya pembuktian keberadaan dan verifikasi keaslian file.
- Minting NFT standar ERC-721 / ERC-1155 dan fitur jual-beli (*marketplace*).
- Transfer kepemilikan karya atau pembatalan/penghapusan (*revocation*) catatan registrasi.
- Mekanisme anti *front-running* berbasis **commit-reveal** (seniman mengirim komitmen `keccak256(imageHash, msg.sender, salt)` terlebih dahulu, lalu membuka data aslinya pada transaksi kedua).
- **Sertifikat verifikasi** per karya (PDF/gambar) dengan **QR code** yang langsung membuka halaman verifikasi untuk `imageHash` terkait.
- *Perceptual hashing* (pHash / dHash) untuk mendeteksi gambar yang telah di-crop, di-resize, atau dikompresi ulang.
- Backend server/proxy khusus untuk menyembunyikan JWT Pinata atau melakukan *indexing* off-chain (The Graph).
- Integrasi hukum/sertifikasi otomatis dengan lembaga HAKI resmi (mis. DJKI / WIPO).
- UI pagination/infinite scroll atau pencarian kompleks sisi server untuk puluhan ribu data (fungsi `getArtworks(offset, limit)` sudah disediakan di kontrak sebagai fondasi).

## 1.6 Metrik Keberhasilan (Success Metrics / KPIs)

| Kategori | Metrik | Target Keberhasilan (MVP) |
| :--- | :--- | :--- |
| **Integritas Smart Contract** | Pencegahan duplikat `_imageHash` & validasi input | `100%` percobaan duplikat dan input tidak valid di-*revert* dengan Custom Error yang sesuai oleh `KanvasChain.sol`. |
| **Determinisme Kriptografi** | Konsistensi SHA-256 lintas browser & OS | `100%` identik dengan tool SHA-256 standar (`sha256sum` / PowerShell `Get-FileHash`) untuk file biner yang sama. |
| **Efisiensi & Aksesibilitas Verifikasi** | Biaya gas, upload, & ketergantungan wallet pada mode baca | `0` gas fee, `0` request upload Pinata, dan `100%` dapat digunakan tanpa ekstensi MetaMask pada tab **Verify Authenticity** dan **Public Registry**. |
| **Kualitas Pengujian** | Kelulusan unit test Hardhat | `100%` test case kontrak (`registerArtwork`, duplicate revert, input validation, `verifyArtwork`, `getAllArtworks`, pagination) lulus. |
| **Kejelasan UX & Retry** | Indikator status 2-langkah & pencegahan double-upload | Pengguna melihat progres tahap aktif; retry Step 2 setelah penolakan MetaMask menghasilkan `0` upload ulang Pinata untuk file yang sama. |

## 1.7 Klaim Sistem & Batasan Klaim

Bagian ini menegaskan apa yang **dibuktikan** dan **tidak dibuktikan** oleh KanvasChain, sekaligus membedakannya dari sistem manajemen hak cipta atau royalti.

| Yang Dibuktikan KanvasChain | Yang **Tidak** Dibuktikan KanvasChain |
| :--- | :--- |
| File dengan hash SHA-256 tertentu **sudah ada** paling lambat pada `timestamp` blok registrasi. | Pendaftar adalah **pembuat asli** karya tersebut. |
| File tersebut didaftarkan oleh wallet `owner` tertentu, dan catatannya tidak dapat diubah atau dihapus. | Kebenaran isi `artistName`, `title`, `medium`, dan `yearCreated` (seluruhnya diisi sendiri oleh pendaftar). |
| File yang diperiksa **identik byte-per-byte** dengan file yang didaftarkan. | Kepemilikan hak cipta secara hukum, hak lisensi, atau hak atas royalti. |

**Positioning:** KanvasChain **tidak mengelola hak cipta maupun aliran dana (royalti)**. Nilai utamanya ada pada sisi **pembuktian**, yaitu siapa pun (kolektor, galeri, kurator, publik) dapat memeriksa keaslian sebuah file karya dan waktu keberadaannya secara **gratis, tanpa wallet, dan tanpa mengunggah file**.

---

# BAGIAN II — SOFTWARE REQUIREMENTS SPECIFICATION (SRS)

## 2.1 Gambaran Umum Sistem & Arsitektur Teknis

**KanvasChain** mengadopsi arsitektur terdesentralisasi tanpa server backend (*serverless / client-to-protocol*). Frontend React berkomunikasi langsung dengan dua layanan eksternal:
1. **Pinata IPFS (REST API & Dedicated/Fallback Gateway)** untuk penyimpanan dan pengambilan file gambar.
2. **Ethereum Node / Provider (Ethers.js v6):**
   - **Read-Only Path (`JsonRpcProvider`):** Digunakan secara default (berbasis `VITE_RPC_URL`) saat pengguna belum menghubungkan wallet atau tidak memasang MetaMask, sehingga **Verify Authenticity** dan **Public Registry** selalu tersedia.
   - **Write / Signed Path (`BrowserProvider` + MetaMask):** Digunakan saat seniman menghubungkan wallet dan menandatangani transaksi `registerArtwork`.

### Diagram Arsitektur Sistem

```mermaid
flowchart LR
    U["Pengguna (Seniman / Verifier / Publik)"] --> UI["Frontend React 19 + Vite 6 + Tailwind v4"]
    subgraph Browser["Client Browser (Secure Context)"]
        UI --> WC["Web Crypto API (SHA-256 Local Hashing)"]
        UI --> PN["Pinata Service (src/utils/pinata.js)"]
        UI --> READ["Ethers.js v6 JsonRpcProvider (Read-Only Fallback)"]
        UI --> WRITE["Ethers.js v6 BrowserProvider + MetaMask (Signed Tx)"]
    end
    PN -- "POST pinFileToIPFS (Bearer Scoped JWT)" --> PAPI["Pinata Legacy Pinning API"]
    UI -- "GET Image Preview (Dedicated + Fallback)" --> PGW["IPFS Gateway"]
    READ -- "JSON-RPC Read (eth_call)" --> NET["Ethereum Network (Hardhat 31337 / Sepolia 11155111)"]
    WRITE -- "JSON-RPC Signed Tx" --> NET
    NET --> SC["Smart Contract (KanvasChain.sol)"]
```

### Struktur Monorepo yang Direncanakan

```text
ProjectAkhirBC/
├── contracts/                      # Workspace Hardhat v2 & Solidity
│   ├── contracts/
│   │   └── KanvasChain.sol         # Smart contract utama
│   ├── scripts/
│   │   └── deploy.js               # Deploy script + merge ABI & address per chainId
│   ├── test/
│   │   └── KanvasChain.test.js     # Unit tests (Hardhat/Chai)
│   ├── hardhat.config.js           # Konfigurasi jaringan localhost & Sepolia
│   ├── .env.example                # Template SEPOLIA_RPC_URL & PRIVATE_KEY
│   └── package.json
├── frontend/                       # Workspace React 19 + Vite 6 + Tailwind v4
│   ├── src/
│   │   ├── contracts/              # Target auto-export ABI & deployments map dari deploy.js
│   │   │   └── KanvasChain.json
│   │   ├── context/
│   │   │   └── Web3Context.jsx     # Dual-provider (Read-Only + MetaMask) & network state
│   │   ├── utils/
│   │   │   ├── pinata.js           # Integrasi Pinata REST API + gateway fallback helper
│   │   │   ├── hash.js             # Helper SHA-256 berbasis crypto.subtle & validasi file
│   │   │   └── contract.js         # Resolver alamat kontrak per chainId & decoder custom error
│   │   ├── components/             # Header, RegisterArtwork, VerifyAuthenticity, PublicRegistry, ArtworkModal
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example                # Template VITE_PINATA_JWT, VITE_PINATA_GATEWAY, VITE_RPC_URL, VITE_DEFAULT_CHAIN_ID
│   └── package.json
├── docs/
│   ├── PRD_SRS_KanvasChain.pdf     # Ekspor PDF dokumen PRD & SRS versi terbaru
│   └── PRD_SRS_KanvasChain_v1.2.md # Dokumen PRD & SRS revisi terbaru (ini)
└── README.md                       # Panduan setup, deployment, & troubleshooting
```

### Tabel Tech Stack & Spesifikasi Lingkungan (Versi Terkunci)

| Komponen | Teknologi / Standar | Versi / Detail Terkunci |
| :--- | :--- | :--- |
| **Runtime** | Node.js LTS | `v22.x` LTS (Node.js 20 sudah *end-of-life* sejak April 2026) |
| **Bahasa Smart Contract** | Solidity | `pragma solidity ^0.8.20;` (compiler di `hardhat.config.js`: `0.8.24`) |
| **Framework & Testing Blockchain** | Hardhat v2 + Toolbox | `hardhat ^2.22.x`, `@nomicfoundation/hardhat-toolbox ^5.x` |
| **Jaringan Target** | Hardhat Localhost & Ethereum Sepolia | Chain ID `31337` & `11155111` |
| **Frontend Framework** | React + Vite | `react ^19.0.0`, `vite ^6.0.0` (inisialisasi wajib dengan `npm create vite@6`, bukan `@latest`, agar versi mayor tidak berubah) |
| **Styling** | Tailwind CSS | `tailwindcss ^4.0.0` (`@tailwindcss/vite`) — Dark mode gallery + gold/amber |
| **Web3 Client Library** | Ethers.js | `ethers ^6.13.x` (`JsonRpcProvider`, `BrowserProvider`, `Contract`) |
| **Hashing Engine** | Browser Web Crypto API | `window.crypto.subtle.digest('SHA-256', arrayBuffer)` |
| **IPFS Storage API** | Pinata Legacy Pinning API (v2) | `POST https://api.pinata.cloud/pinning/pinFileToIPFS` |
| **IPFS Gateway** | Pinata Dedicated Gateway (disarankan) | `https://<subdomain>.mypinata.cloud/ipfs/` (fallback: `https://ipfs.io/ipfs/`, `https://dweb.link/ipfs/`) |

---

## 2.2 Alur Kerja Sistem (Sequence Diagrams)

### Alur 1: Register Artwork (2-Step Flow dengan Pre-Check Duplikat & Cache CID Saat Retry)

Frontend melakukan *read-only pre-check* (`verifyArtwork`) sebelum Step 1 agar tidak mengunggah karya duplikat ke Pinata. Jika Step 1 berhasil lalu Step 2 gagal atau ditolak di MetaMask, `ipfsCid` disimpan di state untuk `imageHash` tersebut sehingga percobaan ulang langsung melompat ke Step 2.

```mermaid
sequenceDiagram
    actor Artist as "Seniman"
    participant UI as "Frontend (Register Artwork)"
    participant Crypto as "Web Crypto API"
    participant Pinata as "Pinata API (pinFileToIPFS)"
    participant MM as "MetaMask & Ethers.js v6"
    participant SC as "KanvasChain.sol"

    Artist->>UI: "Drag-and-drop file gambar (.jpg/.png/.webp, <= 10 MB)"
    UI->>Crypto: "crypto.subtle.digest('SHA-256', arrayBuffer)"
    Crypto-->>UI: "bytes32 imageHash (0x...)"
    UI-->>Artist: "Tampilkan preview gambar & SHA-256 real-time"

    Artist->>UI: "Isi Title, Artist Name, Medium, Year & klik Register"
    UI->>SC: "Pre-check read-only: verifyArtwork(imageHash)"
    alt "exists == true (Duplikat)"
        SC-->>UI: "(true, Artwork)"
        UI-->>Artist: "Tolak proses & tampilkan peringatan duplikat"
    else "exists == false (Belum terdaftar)"
        SC-->>UI: "(false, empty)"
        alt "cachedCid untuk imageHash belum ada"
            Note over UI,Pinata: "Step 1: Upload ke IPFS"
            UI->>Pinata: "POST pinFileToIPFS (FormData + Bearer VITE_PINATA_JWT)"
            Pinata-->>UI: "200 OK { IpfsHash: cid }"
            UI->>UI: "Simpan cachedCid[imageHash] = cid"
        else "cachedCid sudah tersedia (Retry Step 2)"
            Note over UI,Pinata: "Lewati Step 1, gunakan cachedCid"
        end
        Note over UI,SC: "Step 2: Catat On-Chain"
        UI->>MM: "Minta tanda tangan transaksi registerArtwork(...)"
        MM->>Artist: "Popup konfirmasi MetaMask"
        alt "User Approve"
            Artist-->>MM: "Approve transaksi"
            MM->>SC: "Eksekusi registerArtwork(imageHash, cid, title, artist, medium, year)"
            SC-->>MM: "Tx Receipt + Event ArtworkRegistered"
            MM-->>UI: "Transaksi terkonfirmasi"
            UI-->>Artist: "Tampilkan konfirmasi sukses, txHash (link explorer), & ipfsCid"
        else "User Reject / Tx Gagal"
            Artist-->>MM: "Reject transaksi"
            MM-->>UI: "ACTION_REJECTED / error"
            UI-->>Artist: "Tampilkan error & tombol Coba Lagi (tanpa upload ulang IPFS)"
        end
    end
```

### Alur 2: Verify Authenticity (Zero-Upload, Zero-Gas, Tanpa Wajib Wallet)

```mermaid
sequenceDiagram
    actor Verifier as "Kolektor / Verifier"
    participant UI as "Frontend (Verify Authenticity)"
    participant Crypto as "Web Crypto API"
    participant RPC as "Read-Only Provider (JsonRpcProvider / MetaMask)"
    participant SC as "KanvasChain.sol (Read-Only)"
    participant GW as "IPFS Gateway (Dedicated / Fallback)"

    Verifier->>UI: "Drag-and-drop file gambar untuk dicek"
    UI->>Crypto: "crypto.subtle.digest('SHA-256', arrayBuffer)"
    Crypto-->>UI: "bytes32 imageHash"
    UI->>RPC: "Panggil verifyArtwork(imageHash) [tanpa gas, tanpa IPFS upload]"
    RPC->>SC: "eth_call verifyArtwork(imageHash)"
    alt "exists == true"
        SC-->>UI: "(true, Artwork)"
        UI->>GW: "Fetch gambar dari gateway + artwork.ipfsCid"
        GW-->>UI: "Stream gambar IPFS"
        UI-->>Verifier: "Tampilkan badge 'Registered' (terdaftar sejak timestamp oleh owner), perbandingan gambar lokal vs IPFS, metadata, & disclaimer"
    else "exists == false"
        SC-->>UI: "(false, empty)"
        UI-->>Verifier: "Tampilkan status 'Not Registered'"
    end
```

### Alur 3: Public Registry (Read-Only Tanpa Wajib Wallet)

```mermaid
sequenceDiagram
    actor Visitor as "Pengunjung / Publik"
    participant UI as "Frontend (Public Registry)"
    participant RPC as "Read-Only Provider (JsonRpcProvider / MetaMask)"
    participant SC as "KanvasChain.sol (Read-Only)"
    participant GW as "IPFS Gateway (Dedicated / Fallback)"

    Visitor->>UI: "Buka tab Public Registry"
    UI->>RPC: "Panggil getAllArtworks()"
    RPC->>SC: "eth_call getAllArtworks()"
    SC-->>UI: "Artwork[] array"
    UI->>UI: "Balik urutan (terbaru di atas)"
    UI->>GW: "Muat thumbnail lazy-load dari gateway + artwork.ipfsCid"
    GW-->>UI: "Render gambar pada art-gallery card grid"
    UI-->>Visitor: "Tampilkan kartu (klik kartu untuk modal detail penuh)"
```

---

## 2.3 Spesifikasi Kebutuhan Fungsional (Functional Requirements)

### `FR-01` — Manajemen Koneksi Wallet, Dual-Provider & Jaringan
- **Deskripsi:** Sistem menyediakan *read-only provider* secara otomatis untuk seluruh pengunjung dan memungkinkan seniman menghubungkan/memutuskan MetaMask untuk transaksi *write*.
- **Detail Fungsional:**
  - `FR-01.1`: Saat aplikasi dimuat, sistem menginisialisasi `JsonRpcProvider` menggunakan `VITE_RPC_URL` dan `VITE_DEFAULT_CHAIN_ID` (default `31337` untuk lokal atau `11155111` untuk Sepolia) sehingga fitur baca langsung bekerja tanpa MetaMask.
  - `FR-01.2`: Menampilkan tombol `"Connect Wallet"` saat belum terhubung. Jika `window.ethereum` tidak terdeteksi saat tombol diklik, tampilkan pesan informatif dengan tautan instalasi MetaMask (tanpa memblokir tab **Verify Authenticity** dan **Public Registry**).
  - `FR-01.3`: Setelah terhubung via `BrowserProvider`, header menampilkan alamat wallet terpotong (mis. `0x1234...abcd`) dan badge jaringan aktif (`Hardhat Local (31337)` atau `Sepolia (11155111)`).
  - `FR-01.4`: Tombol `"Disconnect"` membersihkan state wallet di frontend, mencoba memanggil `wallet_revokePermissions` (EIP-2255) jika didukung MetaMask, dan menyimpan flag `kanvaschain_wallet_disconnected=true` di `localStorage` agar wallet tidak otomatis terhubung kembali saat halaman di-refresh. Flag dihapus ketika user secara eksplisit mengklik `"Connect Wallet"`.
  - `FR-01.5`: Mendengarkan event `accountsChanged` dan `chainChanged` dari `window.ethereum` untuk memperbarui signer, alamat kontrak aktif (dari peta `deployments[chainId]`), serta state UI secara otomatis.
  - `FR-01.6`: Menampilkan banner peringatan beserta tombol pintas `"Switch Network"` (`wallet_switchEthereumChain`) apabila wallet terhubung ke jaringan yang tidak memiliki alamat kontrak pada `KanvasChain.json`.

### `FR-02` — Client-Side SHA-256 Hashing & Validasi File
- **Deskripsi:** Sistem menghitung hash SHA-256 file gambar secara lokal di browser sebelum melakukan operasi apa pun.
- **Detail Fungsional:**
  - `FR-02.1`: Mendukung format `.jpg`/`.jpeg`, `.png`, dan `.webp`. Validasi dilakukan dengan **kombinasi ekstensi file dan MIME type** (`image/jpeg`, `image/png`, `image/webp`, dengan toleransi jika `file.type === ""` pada OS tertentu asalkan ekstensi valid). File di luar ketentuan ditolak dengan pesan validasi yang jelas.
  - `FR-02.2`: Membatasi ukuran file maksimal `10 MB` (`10 * 1024 * 1024` byte) di sisi klien untuk menjaga performa browser dan kuota gateway/IPFS.
  - `FR-02.3`: Membaca file sebagai `ArrayBuffer` dan menghitung digest menggunakan `window.crypto.subtle.digest('SHA-256', arrayBuffer)`. Jika `window.crypto?.subtle` tidak tersedia (non-Secure Context), tampilkan pesan error yang menjelaskan perlunya `https://` atau `http://localhost`.
  - `FR-02.4`: Mengonversi digest 32-byte menjadi string heksadesimal lowercase berawalan `0x` sepanjang 66 karakter (sesuai tipe `bytes32` Solidity).
  - `FR-02.5`: Menampilkan pratinjau gambar instan melalui `URL.createObjectURL(file)` dan memanggil `URL.revokeObjectURL` saat file diganti atau komponen di-*unmount*.

### `FR-03` — Integrasi Pinata IPFS (`src/utils/pinata.js`)
- **Deskripsi:** Modul utilitas terisolasi untuk mengunggah gambar ke Pinata IPFS dan membentuk URL gateway dengan fallback.
- **Detail Fungsional:**
  - `FR-03.1`: Menggunakan variabel lingkungan:
    - `VITE_PINATA_JWT` untuk header `Authorization: Bearer <token>`
    - `VITE_PINATA_GATEWAY` (disarankan Dedicated Gateway Pinata `https://<subdomain>.mypinata.cloud/ipfs/`; default fallback `https://gateway.pinata.cloud/ipfs/`)
    - `VITE_IPFS_FALLBACK_GATEWAYS` (opsional, dipisah koma, default `https://ipfs.io/ipfs/,https://dweb.link/ipfs/`)
  - `FR-03.2`: Menyediakan file `frontend/.env.example` lengkap dengan komentar panduan pemilihan izin **Legacy `pinFileToIPFS`** pada dashboard Pinata dan tanpa nilai rahasia.
  - `FR-03.3`: Mengirimkan `FormData` berisi file gambar ke endpoint Legacy Pinning API `https://api.pinata.cloud/pinning/pinFileToIPFS` dan mengembalikan properti `IpfsHash` (CID).
  - `FR-03.4`: Menangani kegagalan API secara eksplisit (`401`/`403` JWT tidak valid atau salah scope, `429` rate limit, atau kegagalan jaringan) dan meneruskan pesan error yang dapat ditindaklanjuti ke UI.
  - `FR-03.5`: Menyediakan helper `getIpfsUrls(cid)` yang mengembalikan daftar berurutan `[primaryGatewayUrl, ...fallbackUrls]` untuk digunakan oleh komponen gambar saat `onError` terjadi.

### `FR-04` — Halaman / Tab **Register Artwork**
- **Deskripsi:** Halaman bagi seniman untuk mendaftarkan lukisan ke IPFS dan blockchain.
- **Detail Fungsional:**
  - `FR-04.1`: Area drag-and-drop gambar dengan pratinjau instan, ukuran file, dan tampilan hash SHA-256 secara real-time beserta tombol salin.
  - `FR-04.2`: Form input metadata (semua input teks di-`trim()` sebelum validasi dan submit):
    - `Title`: wajib, `1–150` karakter
    - `Artist Name`: wajib, `1–100` karakter
    - `Medium`: wajib, `1–100` karakter (contoh placeholder: `"Oil on Canvas"`, `"Acrylic"`, `"Digital Painting"`)
    - `Year Created`: wajib, bilangan bulat `1` s.d. tahun berjalan (saat ini `2026`, batas kontrak `<= 9999`)
  - `FR-04.3`: Tombol submit tidak aktif (*disabled*) apabila wallet belum terhubung, jaringan tidak didukung, file belum dipilih/tidak valid, atau ada field form yang tidak memenuhi validasi.
  - `FR-04.4`: Menjalankan alur dengan indikator progres visual yang jelas:
    - **Pre-check:** Memanggil `verifyArtwork(imageHash)` — jika sudah terdaftar, hentikan proses sebelum mengunggah ke Pinata.
    - **Step 1 (IPFS Upload):** Mengunggah file via `src/utils/pinata.js` untuk memperoleh `ipfsCid` dan menyimpannya ke state cache berbasis `imageHash`.
    - **Step 2 (Blockchain Tx):** Memanggil `registerArtwork(_imageHash, _ipfsCid, _title, _artistName, _medium, _yearCreated)` pada `KanvasChain.sol`.
  - `FR-04.5`: Jika Step 2 ditolak pengguna (`ACTION_REJECTED`) atau gagal karena gas/RPC, tampilkan error yang ramah dan **pertahankan `ipfsCid` di state** selama file tidak diganti sehingga klik **Register** ulang langsung menjalankan Step 2 tanpa mengunggah ulang ke Pinata.
  - `FR-04.6`: Setelah transaksi terkonfirmasi, tampilkan kartu konfirmasi berisi `txHash` (tautan klik ke `https://sepolia.etherscan.io/tx/<txHash>` saat di Sepolia), `ipfsCid` (tautan ke gateway IPFS), dan tombol cepat menuju **Public Registry**.
  - `FR-04.7`: Sebelum Step 1, tampilkan pemberitahuan bahwa file yang diunggah akan **tersimpan secara publik dan permanen di IPFS** dalam resolusi asli, sehingga dapat dilihat dan diunduh oleh siapa pun.

### `FR-05` — Halaman / Tab **Verify Authenticity**
- **Deskripsi:** Halaman publik untuk memeriksa apakah suatu file lukisan sudah terdaftar dan asli.
- **Detail Fungsional:**
  - `FR-05.1`: Area drag-and-drop gambar yang menghitung hash SHA-256 secara lokal **tanpa** upload ke Pinata IPFS dan **tanpa** memerlukan koneksi MetaMask.
  - `FR-05.2`: Memanggil `verifyArtwork(_imageHash)` melalui provider read-only aktif (`BrowserProvider` jika wallet berada di jaringan didukung, selain itu otomatis memakai `JsonRpcProvider`).
  - `FR-05.3`: Menampilkan catatan edukasi ringkas bahwa verifikasi bersifat *exact-byte* (kompresi ulang/resize/crop akan menghasilkan hash berbeda).
  - `FR-05.4`: Jika `exists == true`, tampilkan:
    - Badge status **`"Registered"`** yang menonjol, disertai keterangan *"Terdaftar sejak `<tanggal & waktu>` oleh `<owner terpotong>`"*
    - Perbandingan visual **File Lokal Anda** vs **Arsip IPFS Terdaftar** (dimuat via `getIpfsUrls(artwork.ipfsCid)` dengan fallback gateway). Apabila CORS gateway mengizinkan, frontend opsional dapat memverifikasi SHA-256 *blob* IPFS dan menampilkan peringatan jika CID tidak cocok dengan `imageHash`.
    - Metadata lengkap (`Title`, `Artist Name`, `Medium`, `Year Created`)
    - Alamat wallet pendaftar (`owner`, dengan tombol salin dan tautan Sepolia Etherscan jika di `11155111`)
    - Stempel waktu registrasi (`timestamp`) terformat ke tanggal/waktu lokal yang terbaca manusia
  - `FR-05.5`: Jika `exists == false`, tampilkan status **`"Not Registered"`** beserta hash SHA-256 yang dihitung.
  - `FR-05.6`: Pada hasil `"Registered"`, tampilkan disclaimer singkat: *"Status ini membuktikan bahwa file ini sudah tercatat oleh wallet tersebut pada waktu tersebut. Status ini bukan bukti hukum kepemilikan hak cipta, dan nama seniman diisi sendiri oleh pendaftar."*

### `FR-06` — Halaman / Tab **Public Registry**
- **Deskripsi:** Halaman galeri publik yang menampilkan seluruh lukisan terdaftar.
- **Detail Fungsional:**
  - `FR-06.1`: Memanggil `getAllArtworks()` saat halaman dimuat melalui provider read-only (tidak wajib connect wallet), menyediakan tombol refresh manual, dan otomatis menyegarkan data setelah registrasi baru berhasil.
  - `FR-06.2`: Menampilkan karya dalam urutan **terbaru di atas** (*descending* berdasarkan `timestamp`/indeks registrasi) pada tata letak *responsive art-gallery card grid* (1 kolom di mobile, 2 kolom di tablet, 3–4 kolom di desktop).
  - `FR-06.3`: Setiap kartu menampilkan:
    - Thumbnail gambar (`loading="lazy"`) dengan *loading skeleton*, rotasi otomatis ke fallback gateway jika gateway utama gagal, dan *fallback placeholder* jika semua gateway gagal
    - `Title`, `Artist Name`, `Medium`, `Year Created`
    - SHA-256 hash terpotong (`0x9f8a...31c4`) dengan tombol salin (*copy to clipboard*)
    - Tanggal/waktu registrasi (`timestamp`)
  - `FR-06.4`: Mengklik kartu membuka **Modal Detail / Lightbox** yang menampilkan gambar ukuran penuh tanpa terpotong *aspect ratio*, `imageHash` lengkap, `ipfsCid` + tautan buka di gateway, alamat `owner` penuh (plus link Sepolia Etherscan jika di `11155111`), dan seluruh metadata.
  - `FR-06.5`: Menampilkan *empty state* yang informatif (beserta tombol pintas ke **Register Artwork**) apabila belum ada karya terdaftar.

### `FR-07` — Deployment & Ekspor Artefak Kontrak Multi-Jaringan
- **Deskripsi:** Skrip deployment Hardhat mengekspor ABI dan memelihara peta alamat kontrak per jaringan tanpa saling menimpa.
- **Detail Fungsional:**
  - `FR-07.1`: `contracts/scripts/deploy.js` men-deploy `KanvasChain` ke jaringan target (`localhost` atau `sepolia`).
  - `FR-07.2`: Setelah deploy berhasil, skrip memastikan direktori `/frontend/src/contracts/` ada, membaca `/frontend/src/contracts/KanvasChain.json` jika sudah ada, lalu memperbarui `abi` serta melakukan **merge** entri `deployments[chainId] = { address, networkName, deployedAt }` tanpa menghapus entri jaringan lain:
    ```json
    {
      "contractName": "KanvasChain",
      "abi": [],
      "deployments": {
        "31337": {
          "address": "0x...",
          "networkName": "localhost",
          "deployedAt": "2026-12-15T00:00:00.000Z"
        },
        "11155111": {
          "address": "0x...",
          "networkName": "sepolia",
          "deployedAt": "2026-12-15T00:00:00.000Z"
        }
      }
    }
    ```

---

## 2.4 Spesifikasi Smart Contract (`KanvasChain.sol`)

- **Lisensi & Compiler:** `// SPDX-License-Identifier: MIT` dan `pragma solidity ^0.8.20;` (dikompilasi dengan `0.8.24`).

### Konstanta Validasi
- `uint256 public constant MAX_TITLE_LENGTH = 150;`
- `uint256 public constant MAX_ARTIST_LENGTH = 100;`
- `uint256 public constant MAX_MEDIUM_LENGTH = 100;`
- `uint256 public constant MAX_CID_LENGTH = 128;`
- `uint16 public constant MAX_YEAR = 9999;`

### Custom Errors
- `error InvalidImageHash();`
- `error ArtworkAlreadyRegistered(bytes32 imageHash);`
- `error EmptyField(string fieldName);`
- `error FieldTooLong(string fieldName, uint256 maxLength);`
- `error InvalidYear(uint16 yearCreated);`

### Struktur Data (`struct Artwork` — Teroptimasi Storage Packing)

Urutan field dirancang agar `owner` (20 byte) + `yearCreated` (2 byte) + `timestamp` (8 byte) = **30 byte** masuk dalam **1 storage slot**, menghemat ~40.000 gas per transaksi registrasi.

| Field | Tipe Solidity | Deskripsi |
| :--- | :--- | :--- |
| `imageHash` | `bytes32` | Hash SHA-256 dari file lukisan asli (Slot 0). |
| `owner` | `address` | Alamat wallet pendaftar `msg.sender` (Slot 1 — 20 byte). |
| `yearCreated` | `uint16` | Tahun pembuatan karya, rentang `1..9999` (Slot 1 — 2 byte). |
| `timestamp` | `uint64` | Waktu blok `uint64(block.timestamp)` saat registrasi dicatat (Slot 1 — 8 byte). |
| `ipfsCid` | `string` | Content Identifier (CID) dari Pinata IPFS (maks. 128 byte). |
| `title` | `string` | Judul karya seni (maks. 150 byte). |
| `artistName` | `string` | Nama seniman/pelukis (maks. 100 byte). |
| `medium` | `string` | Media karya, mis. `"Oil on Canvas"`, `"Digital Painting"` (maks. 100 byte). |

### State Variables & Events

- `mapping(bytes32 => Artwork) public artworks;` — Menyimpan record `Artwork` berdasarkan kunci `imageHash`.
- `bytes32[] public artworkHashes;` — Menyimpan daftar berurutan seluruh `imageHash` yang terdaftar.
- `event ArtworkRegistered(bytes32 indexed imageHash, string ipfsCid, string title, string artistName, string medium, uint16 yearCreated, address indexed owner, uint64 timestamp);`

### Spesifikasi Fungsi

| Nama Fungsi | Parameter | Visibility & Mutability | Return Type | Kondisi Revert / Perilaku |
| :--- | :--- | :--- | :--- | :--- |
| `registerArtwork` | `bytes32 _imageHash, string calldata _ipfsCid, string calldata _title, string calldata _artistName, string calldata _medium, uint16 _yearCreated` | `external` (state-changing) | `-` | 1. `InvalidImageHash` jika `_imageHash == bytes32(0)`<br>2. `ArtworkAlreadyRegistered` jika `artworks[_imageHash].timestamp != 0`<br>3. `EmptyField` jika panjang byte `_ipfsCid`, `_title`, `_artistName`, atau `_medium` bernilai `0`<br>4. `FieldTooLong` jika panjang byte melebihi konstanta `MAX_*_LENGTH`<br>5. `InvalidYear` jika `_yearCreated == 0 \|\| _yearCreated > MAX_YEAR` |
| `verifyArtwork` | `bytes32 _imageHash` | `external view` | `(bool exists, Artwork memory artwork)` | Mengembalikan `(false, empty Artwork)` jika `artworks[_imageHash].timestamp == 0`; mengembalikan `(true, artworks[_imageHash])` jika ditemukan. |
| `getAllArtworks` | `-` | `external view` | `Artwork[] memory` | Mengiterasi `artworkHashes` dan mengembalikan seluruh struct `Artwork` (urutan registrasi terlama → terbaru). |
| `getArtworkCount` | `-` | `external view` | `uint256` | Mengembalikan `artworkHashes.length`. |
| `getArtworks` | `uint256 _offset, uint256 _limit` | `external view` | `Artwork[] memory` | Mengembalikan potongan (*slice*) array `Artwork` mulai dari `_offset` sebanyak maksimal `_limit` item (mengembalikan array kosong jika `_offset >= artworkHashes.length` atau `_limit == 0`). |

---

## 2.5 Spesifikasi Antarmuka Pengguna & Pengalaman Pengguna (UI/UX)

### Arahan Estetika
**Minimalist, Modern Art-Gallery Aesthetic:** Antarmuka mengusung mode gelap (*clean dark mode*) yang elegan layaknya galeri seni kontemporer, memfokuskan perhatian pada warna asli lukisan dengan aksen emas/amber (*gold/amber*) yang subtil untuk elemen interaktif utama dan badge keaslian.

### Design Tokens (Palet, Kontras & Tipografi)

| Kategori | Token / Peran | Nilai / Spesifikasi |
| :--- | :--- | :--- |
| **Background Utama** | Canvas Dark | `#0B0B0F` |
| **Surface / Card** | Gallery Charcoal | `#14141B` |
| **Border / Divider** | Subtle Slate | `#262633` |
| **Aksen Utama (CTA / Highlight)** | Museum Gold / Amber | `#D4AF37` / `#F59E0B` (hover: `#FBBF24`) |
| **Teks di Atas Tombol Aksen Gold** | Obsidian Ink | `#0B0B0F` (**wajib gelap** agar memenuhi WCAG AA >= 4.5:1; dilarang teks putih di atas tombol gold) |
| **Teks Utama (di atas latar gelap)** | Warm Ivory | `#F5F5F4` |
| **Teks Sekunder (di atas latar gelap)** | Muted Stone | `#9CA3AF` |
| **Semantic: Verified** | Emerald | `#10B981` (background tint transparan + teks `#34D399` / `#6EE7B7` agar kontras tinggi) |
| **Semantic: Not Registered / Error** | Crimson | `#EF4444` (background tint transparan + teks `#FCA5A5` / `#F87171`) |
| **Tipografi Judul** | Editorial Serif | `Playfair Display` / `Cormorant Garamond` (fallback `serif`) |
| **Tipografi UI & Form** | Clean Sans-Serif | `Inter` / `Plus Jakarta Sans` (fallback `sans-serif`) |
| **Tipografi Hash & Address** | Monospace | `JetBrains Mono` / `ui-monospace` |

### Struktur Navigasi & Responsivitas
- **Header:** Logo/brand **KanvasChain**, navigasi 3 tab (**Register Artwork**, **Verify Authenticity**, **Public Registry**), indikator jaringan aktif, serta tombol **Connect Wallet / Disconnect** di sisi kanan.
- **Responsivitas:** Layout adaptif untuk mobile (`< 640px`), tablet (`640px–1024px`), dan desktop (`> 1024px`) tanpa horizontal overflow. Modal lightbox pada **Public Registry** harus dapat ditutup lewat tombol `Esc`, ikon close, atau klik *backdrop*.

---

## 2.6 Kebutuhan Non-Fungsional (Non-Functional Requirements)

| ID | Kategori | Spesifikasi Kebutuhan |
| :--- | :--- | :--- |
| **NFR-01** | **Keamanan & Integritas Kriptografis** | - Smart contract menjadi *single source of truth* untuk kepemilikan dan pencegahan duplikat.<br>- Hash SHA-256 menjamin *collision resistance* untuk deteksi perubahan file hingga level 1 bit.<br>- File `.env` pada `/contracts` dan `/frontend` wajib masuk `.gitignore`.<br>- **Security Advisory (Pinata JWT):** Karena `VITE_PINATA_JWT` disematkan pada bundle client-side, nilai JWT dapat diinspeksi melalui DevTools. Untuk tahap MVP/akademik, wajib gunakan **Scoped API Key** Pinata dengan izin hanya **Legacy `pinFileToIPFS`** dan batasi kuota. Untuk produksi komersial, pindahkan proses pinning ke backend proxy atau *signed upload endpoint*. |
| **NFR-02** | **Kinerja & Efisiensi Gas** | - Komputasi SHA-256 lokal di browser selesai dalam `< 500 ms` untuk file gambar `<= 10 MB`.<br>- *Storage packing* & Custom Errors diterapkan pada `KanvasChain.sol` untuk efisiensi gas registrasi.<br>- `verifyArtwork`, `getAllArtworks`, `getArtworkCount`, dan `getArtworks` bersifat `view` (0 gas saat dipanggil dari client).<br>- Batas panjang string mencegah pembengkakan payload `getAllArtworks()`. |
| **NFR-03** | **Reliabilitas & Ketersediaan** | - Gambar dipin secara persisten melalui Pinata IPFS sehingga tidak hilang oleh *garbage collection* node IPFS.<br>- Frontend menggunakan Dedicated Gateway sebagai prioritas utama dan otomatis jatuh ke fallback gateway publik (`ipfs.io`, `dweb.link`) jika terjadi `429`/timeout, dengan *fallback placeholder* visual di akhir rantai. |
| **NFR-04** | **Usabilitas & Aksesibilitas** | - Rasio kontras seluruh pasangan teks & latar memenuhi standar WCAG AA (`>= 4.5:1`), termasuk teks gelap `#0B0B0F` pada tombol gold/amber.<br>- Setiap aksi Web3 menampilkan status progres eksplisit (*Checking Registry*, *Uploading to IPFS*, *Waiting for MetaMask Signature*, *Confirming on Blockchain*, *Confirmed* / *Failed*). |
| **NFR-05** | **Kompatibilitas & Maintainabilitas** | - Mendukung browser modern (Chrome, Edge, Firefox, Brave) dengan atau tanpa ekstensi MetaMask (mode baca tetap berjalan tanpa MetaMask).<br>- **Catatan Secure Context:** `window.crypto.subtle` hanya tersedia di `https://`, `http://localhost`, atau `http://127.0.0.1`.<br>- Pemisahan bersih `/contracts` dan `/frontend` dengan versi mayor terkunci memudahkan reproduksi lingkungan. |

---

## 2.7 Batasan Sistem, Asumsi, & Risiko

### Asumsi & Batasan
1. Untuk **mendaftar karya**, pengguna memiliki ekstensi MetaMask dan saldo ETH (ETH lokal dari node Hardhat atau Sepolia testnet ETH). Untuk **memverifikasi** dan **melihat galeri**, MetaMask tidak diwajibkan selama `VITE_RPC_URL` aktif.
2. Pengembang telah menyiapkan akun Pinata (Scoped JWT izin Legacy `pinFileToIPFS` + Dedicated Gateway) pada `frontend/.env`.
3. Pengujian lokal dijalankan melalui `http://localhost` agar Web Crypto API (`crypto.subtle`) aktif.
4. **Keputusan Desain (File Asli di IPFS):** Untuk MVP, file yang diunggah ke IPFS adalah **file asli resolusi penuh** (bukan versi preview/watermark). Keputusan ini dipilih agar pratinjau IPFS dapat dibandingkan langsung dengan file lokal saat verifikasi dan agar alur registrasi tetap sederhana. Konsekuensinya dijelaskan pada Matriks Risiko.
5. **Catatan Pengembangan Lokal (Hardhat Reset):** Setiap kali `npx hardhat node` di-restart, state blockchain lokal ter-reset (kontrak perlu di-deploy ulang) dan pengguna perlu melakukan *Clear activity tab data* / reset nonce akun di MetaMask agar transaksi berikutnya tidak gagal karena *nonce mismatch*.

### Matriks Risiko & Mitigasi

| Risiko | Dampak | Probabilitas | Strategi Mitigasi |
| :--- | :--- | :--- | :--- |
| **Sensitivitas Exact-Byte SHA-256** (kompresi, resize, atau strip EXIF mengubah hash) | File yang sama secara visual namun terkompresi ulang akan terbaca `"Not Registered"`. | Tinggi | Edukasi eksplisit di UI bahwa verifikasi hanya berlaku untuk **file asli (*exact original file*)** yang belum dimodifikasi/dikompresi oleh aplikasi pihak ketiga (WhatsApp/Instagram). |
| **Ketidakcocokan `imageHash` vs `ipfsCid`** (smart contract tidak dapat memverifikasi isi file IPFS secara on-chain) | Pihak jahat dapat mendaftarkan hash lukisan A tetapi menyertakan CID gambar B. | Sedang | Pada **Verify Authenticity**, tampilkan pratinjau file lokal berdampingan dengan gambar dari IPFS agar perbedaan visual langsung terlihat; opsional verifikasi ulang SHA-256 *blob* gateway bila CORS mengizinkan. |
| **Orphaned File di IPFS** (Step 1 upload Pinata sukses, lalu user menolak transaksi MetaMask di Step 2) | File tersimpan di Pinata tanpa catatan di blockchain, atau terunggah ganda saat retry. | Sedang | Lakukan *pre-check* `verifyArtwork` sebelum Step 1, cache `ipfsCid` berdasarkan `imageHash` agar retry langsung masuk Step 2 tanpa upload ulang, dan beri peringatan agar user tidak menutup tab sebelum Step 2 selesai. |
| **Rate Limit (`429`) Public IPFS Gateway** | Thumbnail di **Public Registry** gagal dimuat saat banyak kartu dibuka bersamaan. | Tinggi (bila pakai public gateway) | Gunakan **Dedicated Gateway Pinata** pada `VITE_PINATA_GATEWAY`, aktifkan `loading="lazy"`, dan terapkan fallback otomatis ke gateway lain (`ipfs.io`, `dweb.link`). |
| **Eksposur `VITE_PINATA_JWT` di Client Bundle** | Token berpotensi disalahgunakan jika aplikasi dipublikasikan ke internet terbuka. | Sedang | Gunakan *Scoped JWT* khusus Legacy `pinFileToIPFS` dengan batas kuota untuk demo/kuliah; rencanakan backend proxy untuk versi produksi. |
| **Pendaftar Pertama Belum Tentu Pembuat Asli** (siapa pun yang memegang file asli dapat mendaftarkannya lebih dulu; `artistName` diisi bebas) | Status `"Registered"` dapat disalahartikan sebagai bukti kepemilikan hak cipta. | Sedang | Gunakan label `"Registered"` (bukan `"Verified Original"`), tampilkan `owner` dan `timestamp` secara menonjol, sertakan disclaimer `FR-05.6`, dan edukasi seniman untuk mendaftarkan karya **sebelum** file dibagikan ke pihak lain. |
| **Front-Running Transaksi di Mempool** (transaksi `registerArtwork` yang masih *pending* terlihat publik sehingga `imageHash` dan `ipfsCid` dapat disalin dan didaftarkan lebih dulu dengan gas lebih tinggi) | Penyerang tercatat sebagai `owner` atas file milik seniman. | Rendah (Hardhat lokal) / Sedang (Sepolia) | Untuk MVP, risiko didokumentasikan dan diterima. Mitigasi lanjutan: pola **commit-reveal** pada Future Roadmap. |
| **File Asli Bersifat Publik di IPFS** (keputusan desain MVP) | Siapa pun dapat mengunduh file asli resolusi penuh; memiliki file yang lolos verifikasi tidak membuktikan orang tersebut adalah pemilik karya. | Tinggi | Tampilkan pemberitahuan `FR-04.7` sebelum upload; tegaskan pada UI bahwa status `"Registered"` merujuk ke wallet `owner`, bukan ke orang yang sedang memeriksa file. Alternatif masa depan: unggah versi preview/watermark ke IPFS sementara hash tetap dihitung dari file asli. |
| **Pertumbuhan Payload `getAllArtworks()`** | Waktu muat Public Registry melambat jika jumlah karya sangat besar. | Rendah (di MVP) | Batasi panjang string di kontrak (`MAX_*_LENGTH`), gunakan lazy loading gambar, dan sediakan fungsi `getArtworkCount()` + `getArtworks(offset, limit)` sejak v1 agar pagination UI dapat ditambahkan tanpa redeploy kontrak. |

---

## 2.8 Rencana Pengujian & Verifikasi (Test Plan & Acceptance Matrix)

### Pengujian Smart Contract (`contracts/test/KanvasChain.test.js`)

| ID Test Case | Skenario Pengujian | Input / Aksi | Ekspektasi Hasil |
| :--- | :--- | :--- | :--- |
| **TC-SC-01** | Deployment awal kontrak | Deploy `KanvasChain.sol` | Kontrak ter-deploy sukses; `getArtworkCount() == 0` dan `getAllArtworks().length == 0`. |
| **TC-SC-02** | Registrasi karya valid | Panggil `registerArtwork` dengan `imageHash`, `ipfsCid`, metadata valid, dan `yearCreated` (`2026`) | Transaksi berhasil; event `ArtworkRegistered` ter-emit lengkap (termasuk `medium` & `yearCreated`); `owner == msg.sender`, `timestamp > 0`. |
| **TC-SC-03** | Pencegahan duplikat hash | Panggil `registerArtwork` lagi menggunakan `imageHash` terdaftar (oleh akun sama & akun berbeda) | Transaksi di-*revert* dengan custom error `ArtworkAlreadyRegistered(imageHash)`. |
| **TC-SC-04** | Validasi input kosong & tahun tidak valid | Panggil `registerArtwork` dengan `bytes32(0)`, field string kosong, `yearCreated == 0`, atau `yearCreated == 10000` | Transaksi di-*revert* dengan `InvalidImageHash`, `EmptyField`, atau `InvalidYear`. |
| **TC-SC-05** | Validasi batas panjang string (`maxLength`) | Panggil `registerArtwork` dengan `title > 150` byte, `artistName > 100` byte, `medium > 100` byte, atau `ipfsCid > 128` byte | Transaksi di-*revert* dengan custom error `FieldTooLong`. |
| **TC-SC-06** | Verifikasi karya terdaftar vs tidak terdaftar | Panggil `verifyArtwork(registeredHash)` dan `verifyArtwork(unknownHash)` | Hash terdaftar mengembalikan `(true, Artwork)` lengkap; hash tak terdaftar mengembalikan `(false, empty)`. |
| **TC-SC-07** | Multi-account, `getAllArtworks`, & Pagination | Daftarkan 3 karya dari 2 akun berbeda; panggil `getAllArtworks()`, `getArtworkCount()`, dan `getArtworks(offset, limit)` termasuk edge case `offset >= length` dan `limit == 0` | `owner` akurat per pendaftar; `getArtworkCount() == 3`; `getArtworks` mengembalikan slice akurat tanpa revert pada batas ujung. |

### Pengujian Frontend & Integrasi End-to-End

| ID Test Case | Skenario Pengujian | Langkah Pengujian | Ekspektasi Hasil |
| :--- | :--- | :--- | :--- |
| **TC-FE-01** | Akses Read-Only Tanpa MetaMask | Buka app di browser/profile tanpa MetaMask (atau tanpa klik Connect Wallet); buka **Public Registry** dan cek file di **Verify Authenticity** | Galeri tetap termuat dan verifikasi tetap bekerja via `JsonRpcProvider` (`VITE_RPC_URL`) tanpa error. |
| **TC-FE-02** | Koneksi, perpindahan jaringan, & Disconnect MetaMask | Klik `Connect Wallet`, ubah akun/jaringan (`31337` ↔ `11155111` ↔ jaringan tak didukung), klik `Disconnect`, lalu refresh halaman | Alamat & jaringan terupdate akurat; banner peringatan muncul di jaringan tak didukung; setelah `Disconnect` + refresh, wallet tidak otomatis connect kembali. |
| **TC-FE-03** | Determinisme SHA-256 & validasi file | Upload file `.png`/`.webp` valid (bandingkan dengan `sha256sum` / `Get-FileHash`), lalu coba file `.pdf` dan gambar `> 10 MB` | Hash file valid `100%` identik dengan OS; file `.pdf` dan file `> 10 MB` ditolak sebelum hashing/upload dengan pesan validasi jelas. |
| **TC-FE-04** | Alur 2-langkah Register Artwork & Retry Aman | Isi form valid, upload gambar, klik Register, **tolak** popup MetaMask di Step 2, lalu klik Register ulang dan **setujui** | Percobaan pertama mengunggah ke Pinata sekali; percobaan kedua **langsung melompat ke Step 2 tanpa memanggil `pinFileToIPFS` lagi**; transaksi sukses & karya tampil paling atas di **Public Registry**. |
| **TC-FE-05** | Blokir registrasi duplikat di UI | Unggah file yang sama persis dan coba daftarkan ulang | Pre-check mendeteksi duplikat sebelum Step 1 (0 request Pinata) dan menampilkan pesan error jelas. |
| **TC-FE-06** | Verify Authenticity (Asli vs Diubah 1 Piksel) | Cek file asli di tab **Verify Authenticity**, lalu cek file yang diubah/dikompresi | File asli menampilkan `"Registered"` beserta keterangan waktu & `owner`, disclaimer, perbandingan gambar lokal vs IPFS, dan metadata (0 request `pinFileToIPFS`); file ubahan menampilkan `"Not Registered"`. |
| **TC-FE-07** | Public Registry, Lightbox & Fallback Gateway | Buka **Public Registry**, klik satu kartu, uji simulasi kegagalan gateway utama | Kartu urut terbaru di atas; modal lightbox menampilkan gambar utuh, metadata lengkap, & link Etherscan (di Sepolia); gambar jatuh ke fallback gateway / placeholder tanpa broken image. |
| **TC-FE-08** | Penanganan error operasional | Gunakan JWT Pinata invalid / salah scope / hentikan node RPC | Aplikasi menampilkan notifikasi error informatif yang dapat pulih (*recoverable*) tanpa layar putih (*crash*). |

---

## 2.9 Roadmap Implementasi

Implementasi dieksekusi dalam 4 fase berurutan:

1. **Fase 1 — Inisialisasi `/contracts` & Smart Contract:** Pastikan seluruh anggota memakai Node.js `22.x` LTS, lalu setup proyek Hardhat v2 (`0.8.24`), implementasi `KanvasChain.sol` (storage packing, custom errors, validasi batas panjang & tahun, pagination helper), penulisan unit test `KanvasChain.test.js` (`TC-SC-01` s.d. `TC-SC-07`), dan verifikasi seluruh test lulus.
2. **Fase 2 — Deployment Script Multi-Network & Konfigurasi Jaringan:** Implementasi `scripts/deploy.js` (auto-export ABI + *merge* `deployments[chainId]` ke `/frontend/src/contracts/KanvasChain.json`) serta konfigurasi `hardhat.config.js` untuk `localhost` dan `sepolia`.
3. **Fase 3 — Inisialisasi `/frontend` & Integrasi Inti:** Setup React 19 + Vite 6 + Tailwind CSS v4 (dark gallery aesthetic + WCAG AA gold button contrast), `Web3Context` dual-provider (`JsonRpcProvider` + `BrowserProvider`), `crypto.subtle` hashing & file validator, `src/utils/pinata.js` (Legacy `pinFileToIPFS` + fallback gateway), `.env.example`, dan 3 halaman utama + modal lightbox.
4. **Fase 4 — Pengujian E2E Lokal/Sepolia & Dokumentasi `README.md`:** Menjalankan Hardhat node lokal, deploy kontrak, menguji seluruh skenario `TC-FE-01` s.d. `TC-FE-08` (termasuk tanpa MetaMask dan retry Step 2), serta menyusun panduan lengkap + *troubleshooting* reset nonce MetaMask di `README.md`.
