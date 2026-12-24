import { useEffect, useState } from "react";
import { useWeb3 } from "../context/Web3Context";
import useImageFile from "../hooks/useImageFile";
import { describeContractError } from "../utils/contractErrors";
import { getIpfsUrls } from "../utils/pinata";
import {
  explorerAddressUrl,
  formatTimestamp,
  truncateAddress,
  truncateHash,
} from "../utils/format";
import ArtworkImage from "../components/ArtworkImage";
import FileDrop from "../components/FileDrop";
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  ExternalIcon,
  ImageIcon,
} from "../components/Icons";

function SectionTitle({ children, hint }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-3">
      <h2 className="font-display text-lg text-ivory">{children}</h2>
      {hint && <span className="text-[11px] text-muted">{hint}</span>}
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-xl border border-line bg-canvas/40 p-3">
      <p className="text-[11px] uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 break-words text-sm text-ivory">{value}</p>
    </div>
  );
}

function Detail({ label, value, onCopy, copied, mono = true }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-line bg-canvas/40 p-3">
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wider text-muted">{label}</p>
        <p className={`mt-1 break-all ${mono ? "font-mono text-[11px] text-ivory" : "text-xs text-ivory"}`}>
          {value}
        </p>
      </div>
      {onCopy && (
        <button
          type="button"
          onClick={onCopy}
          className="shrink-0 rounded-lg border border-line p-1.5 text-muted transition hover:border-gold/40 hover:text-ivory"
          aria-label={`Salin ${label}`}
        >
          {copied ? <CheckIcon className="h-3.5 w-3.5 text-emerald-bright" /> : <CopyIcon className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
  );
}

function Compare({ label, children }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-canvas/40">
      <p className="border-b border-line px-3 py-2 text-[11px] uppercase tracking-wider text-muted">{label}</p>
      <div className="flex h-40 items-center justify-center bg-canvas p-2">{children}</div>
    </div>
  );
}

export default function VerifyAuthenticity({ onNavigate }) {
  const { contract, contractIssue, chainId } = useWeb3();
  const { file, previewUrl, hash, hashing, error: hashError, selectFile } = useImageFile();

  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    setResult(null);

    if (!hash || !contract) return undefined;

    let cancelled = false;
    setChecking(true);
    setError("");

    contract
      .verifyArtwork(hash)
      .then(([exists, artwork]) => {
        if (!cancelled) setResult({ exists, artwork });
      })
      .catch((err) => {
        if (!cancelled) setError(describeContractError(err));
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hash, contract]);

  function handleFile(nextFile) {
    setResult(null);
    setError("");
    selectFile(nextFile);
  }

  async function copy(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => {
        setCopied((current) => (current === key ? "" : current));
      }, 2000);
    } catch {
      setError("Gagal menyalin ke clipboard.");
    }
  }

  const artwork = result?.exists ? result.artwork : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ivory sm:text-4xl">Verify Authenticity</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Cek apakah file gambar ini terdaftar di KanvasChain. Hash dihitung di browser, tanpa upload dan tanpa biaya
          gas — dan tidak perlu MetaMask.
        </p>
      </div>

      {contractIssue && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Kontrak belum siap.</strong> {contractIssue} Deploy KanvasChain di jaringan ini,
            lalu perbarui <span className="font-mono">frontend/src/contracts/KanvasChain.json</span>.
          </p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="card p-5 sm:p-6">
          <SectionTitle hint="exact-byte check">File yang akan dicek</SectionTitle>
          <FileDrop file={file} previewUrl={previewUrl} error={hashError} onFile={handleFile} />

          <div className="mt-4 rounded-xl border border-line bg-canvas/40 p-3 text-[11px] leading-relaxed text-muted">
            <p className="font-medium text-ivory">Kenapa bisa “Not Registered” padahal karya asli?</p>
            <p className="mt-1">
              Verifikasi membandingkan SHA-256 file asli. Kompresi ulang, resize, crop, atau menghapus metadata
              (mis. melalui WhatsApp/Instagram) menghasilkan hash berbeda. Unggah file asli yang belum dimodifikasi.
            </p>
          </div>

          {hash && (
            <div className="mt-4 rounded-xl border border-line bg-canvas/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider text-muted">imageHash</span>
                <button
                  type="button"
                  onClick={() => copy(hash, "verify-hash")}
                  className="inline-flex items-center gap-1 text-[11px] text-muted transition hover:text-ivory"
                >
                  {copied === "verify-hash" ? (
                    <CheckIcon className="h-3.5 w-3.5 text-emerald-bright" />
                  ) : (
                    <CopyIcon className="h-3.5 w-3.5" />
                  )}
                  {copied === "verify-hash" ? "Tersalin" : "Salin"}
                </button>
              </div>
              <p className="mt-1 break-all font-mono text-[11px] leading-relaxed text-ivory">{hash}</p>
            </div>
          )}
        </section>

        <section className="card p-5 sm:p-6">
          <SectionTitle hint={chainId ? `Chain ${chainId}` : "RPC"}>Hasil verifikasi</SectionTitle>

          {!contract ? (
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-xs text-amber-200">
              <p className="font-medium">Alamat kontrak belum tersedia</p>
              <p className="mt-1">{contractIssue || "Deploy kontrak atau periksa konfigurasi RPC."}</p>
            </div>
          ) : hashing ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-gold" />
              <p className="mt-3 text-sm text-ivory">Memeriksa registry...</p>
              <p className="mt-1 text-[11px] text-muted">0 gas · 0 upload IPFS · tanpa wallet</p>
            </div>
          ) : error ? (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-xs text-red-bright">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{error}</p>
            </div>
          ) : artwork ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/5 p-4">
                <div className="flex items-start gap-2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald/15">
                    <CheckIcon className="h-4 w-4 text-emerald-bright" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-emerald-bright">Registered</p>
                    <p className="mt-0.5 text-xs text-muted">
                      Terdaftar sejak {formatTimestamp(artwork.timestamp)} oleh{" "}
                      {truncateAddress(artwork.owner)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Info label="Title" value={artwork.title} />
                <Info label="Artist Name" value={artwork.artistName} />
                <Info label="Medium" value={artwork.medium} />
                <Info label="Year Created" value={String(artwork.yearCreated)} />
              </div>

              <div className="overflow-hidden rounded-xl border border-line bg-canvas/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] uppercase tracking-wider text-muted">imageHash</p>
                  <button
                    type="button"
                    onClick={() => copy(artwork.imageHash, "artwork-hash")}
                    className="inline-flex items-center gap-1 text-[11px] text-muted transition hover:text-ivory"
                  >
                    {copied === "artwork-hash" ? (
                      <CheckIcon className="h-3.5 w-3.5 text-emerald-bright" />
                    ) : (
                      <CopyIcon className="h-3.5 w-3.5" />
                    )}
                    {copied === "artwork-hash" ? "Tersalin" : "Salin"}
                  </button>
                </div>
                <p className="mt-1 break-all font-mono text-[11px] leading-relaxed text-ivory">
                  {artwork.imageHash}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <span className="text-[11px] text-muted">Owner</span>
                  <code className="font-mono text-[11px] text-ivory">{artwork.owner}</code>
                  <button
                    type="button"
                    onClick={() => copy(artwork.owner, "owner")}
                    className="rounded-lg border border-line px-2 py-1 text-[11px] text-muted transition hover:border-gold/40 hover:text-ivory"
                  >
                    {copied === "owner" ? "Tersalin" : "Salin"}
                  </button>
                  {explorerAddressUrl(artwork.owner, chainId) && (
                    <a
                      href={explorerAddressUrl(artwork.owner, chainId)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-gold hover:underline"
                    >
                      Buka di Etherscan <ExternalIcon className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11px] uppercase tracking-wider text-muted">Perbandingan gambar</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Compare label="File Lokal Anda">
                    {previewUrl ? (
                      <img src={previewUrl} alt="File lokal" className="h-full w-full object-contain" />
                    ) : (
                      <span className="text-[11px] text-muted">Tidak ada pratinjau</span>
                    )}
                  </Compare>
                  <Compare label="Arsip IPFS Terdaftar">
                    <ArtworkImage
                      cid={artwork.ipfsCid}
                      alt={`Arsip IPFS untuk ${artwork.title}`}
                      className="h-full w-full"
                      eager
                    />
                  </Compare>
                </div>
                <p className="mt-2 text-[11px] text-muted">
                  Kedua sisi harus identik byte-per-byte. Bila tampil berbeda, file yang Anda cek bukan file
                  yang sama dengan yang terdaftar.
                </p>
              </div>

              <p className="rounded-xl border border-line bg-canvas/40 p-3 text-[11px] leading-relaxed text-muted">
                Status ini membuktikan bahwa file ini sudah tercatat oleh wallet tersebut pada waktu tersebut.
                Status ini bukan bukti hukum kepemilikan hak cipta, dan nama seniman diisi sendiri oleh
                pendaftar.
              </p>

              <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
                <span className="rounded-full border border-line px-2 py-1">CID: {artwork.ipfsCid.slice(0, 14)}...</span>
                <a
                  href={getIpfsUrls(artwork.ipfsCid)[0] || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-gold hover:underline"
                >
                  Buka di gateway IPFS <ExternalIcon className="h-3 w-3" />
                </a>
                <span>· {truncateHash(artwork.imageHash)}</span>
              </div>
            </div>
          ) : result && !result.exists ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-4">
                <div className="flex items-center gap-2 text-red-bright">
                  <AlertIcon className="h-4 w-4" />
                  <p className="text-sm font-semibold">Not Registered</p>
                </div>
                <p className="mt-1 text-xs text-muted">
                  File ini tidak ditemukan di registry KanvasChain, atau hash-nya berbeda dari file asli yang
                  terdaftar.
                </p>
              </div>

              <div className="rounded-xl border border-line bg-canvas/40 p-3">
                <p className="text-[11px] uppercase tracking-wider text-muted">imageHash yang dihitung</p>
                <p className="mt-1 break-all font-mono text-[11px] leading-relaxed text-ivory">{hash}</p>
              </div>

              <button type="button" onClick={() => onNavigate("register")} className="ghost-btn w-full">
                Daftarkan karya ini
              </button>

              <p className="text-[11px] leading-relaxed text-muted">
                Pastikan file belum dikompresi, di-crop, atau di-resize dan bukan hasil pengiriman
                WhatsApp/Instagram. Jika ini file asli yang belum pernah didaftarkan, gunakan tab Register
                Artwork.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-xl border border-line bg-surface-2 text-muted">
                <ImageIcon className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm text-muted">Pilih gambar untuk mulai memverifikasi.</p>
              <p className="mt-1 text-[11px] text-muted">
                Proses ini berjalan di browser dan tidak mengunggah file ke IPFS.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}