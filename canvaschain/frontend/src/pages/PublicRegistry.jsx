import { useEffect, useState } from "react";
import { useWeb3 } from "../context/Web3Context";
import ArtworkImage from "../components/ArtworkImage";
import Modal from "../components/Modal";
import { describeContractError } from "../utils/contractErrors";
import { getIpfsUrls } from "../utils/pinata";
import {
  explorerAddressUrl,
  formatTimestamp,
  truncateAddress,
  truncateHash,
} from "../utils/format";
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  ExternalIcon,
  ImageIcon,
  RefreshIcon,
} from "../components/Icons";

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

function ArtworkCard({ artwork, onOpen, copied, onCopy }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
      className="card group cursor-pointer overflow-hidden transition hover:-translate-y-0.5 hover:border-gold/40"
    >
      <div className="aspect-[4/3] overflow-hidden bg-surface-2">
        <ArtworkImage
          cid={artwork.ipfsCid}
          alt={`${artwork.title} oleh ${artwork.artistName}`}
          className="h-full w-full"
        />
      </div>
      <div className="p-4">
        <h3 className="truncate font-display text-lg text-ivory">{artwork.title}</h3>
        <p className="mt-0.5 truncate text-sm text-muted">
          {artwork.artistName} · {artwork.medium} · {artwork.yearCreated}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <code className="truncate font-mono text-[11px] text-muted">{truncateHash(artwork.imageHash)}</code>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onCopy(artwork.imageHash);
            }}
            className="rounded-lg border border-line p-1.5 text-muted transition hover:border-gold/40 hover:text-ivory"
            aria-label="Salin imageHash"
          >
            {copied === artwork.imageHash ? (
              <CheckIcon className="h-3.5 w-3.5 text-emerald-bright" />
            ) : (
              <CopyIcon className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
        <p className="mt-2 text-[11px] text-muted">{formatTimestamp(artwork.timestamp)}</p>
      </div>
    </div>
  );
}

export default function PublicRegistry({ onNavigate }) {
  const { contract, contractIssue, chainId } = useWeb3();
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [copied, setCopied] = useState("");
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!contract) {
      setArtworks([]);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    contract
      .getAllArtworks()
      .then((list) => {
        if (cancelled) return;
        setArtworks([...list].reverse());
      })
      .catch((err) => {
        if (!cancelled) setError(describeContractError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [contract, nonce]);

  useEffect(() => {
    const handleRegistered = () => setNonce((value) => value + 1);
    window.addEventListener("kanvaschain:registered", handleRegistered);
    return () => window.removeEventListener("kanvaschain:registered", handleRegistered);
  }, []);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-ivory sm:text-4xl">Public Registry</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Seluruh karya yang terdaftar di KanvasChain, urutkan dari yang terbaru. Tidak perlu wallet dan
            tidak perlu biaya apa pun untuk menjelajahi galeri.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNonce((value) => value + 1)}
          disabled={loading || !contract}
          className="ghost-btn !px-3 !py-2 text-xs"
        >
          <RefreshIcon />
          {loading ? "Memuat..." : "Refresh"}
        </button>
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

      {!contract ? (
        <div className="card p-8 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl border border-amber-400/20 bg-amber-400/5 text-amber-200">
            <AlertIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 font-display text-xl text-ivory">Galeri belum dapat dimuat</h2>
          <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-muted">
            {contractIssue || "Alamat kontrak untuk jaringan ini belum terdaftar."} Pastikan KanvasChain
            terdeploy di chain {chainId ?? "—"} dan file ABI/alamat di frontend sudah diperbarui.
          </p>
        </div>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="card overflow-hidden">
              <div className="aspect-[4/3] animate-pulse bg-surface-2" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-2/3 animate-pulse rounded bg-surface-2" />
                <div className="h-3 w-full animate-pulse rounded bg-surface-2" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-surface-2" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="card p-6 text-center">
          <AlertIcon className="mx-auto h-6 w-6 text-red-bright" />
          <h2 className="mt-3 font-display text-xl text-ivory">Gagal memuat registry</h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-muted">{error}</p>
          <button
            type="button"
            onClick={() => setNonce((value) => value + 1)}
            className="ghost-btn mt-4"
          >
            Coba lagi
          </button>
        </div>
      ) : artworks.length === 0 ? (
        <div className="card p-8 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl border border-line bg-surface-2 text-muted">
            <ImageIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 font-display text-xl text-ivory">Belum ada karya terdaftar</h2>
          <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-muted">
            Saat ini belum ada karya di registry ini. Daftarkan lukisan pertama Anda untuk memulai.
          </p>
          <button type="button" onClick={() => onNavigate("register")} className="gold-btn mt-5">
            Daftarkan karya pertama <ArrowRightIcon />
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>{artworks.length} karya</span>
            <span>Urutan terbaru di atas</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {artworks.map((artwork) => (
              <ArtworkCard
                key={artwork.imageHash}
                artwork={artwork}
                copied={copied}
                onCopy={(hash) => copy(hash, hash)}
                onOpen={() => setSelected(artwork)}
              />
            ))}
          </div>
        </>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} labelledBy="artwork-detail-title">
        {selected && (
          <>
            <div className="relative">
              <div className="aspect-[16/10] w-full overflow-hidden bg-canvas">
                <ArtworkImage
                  cid={selected.ipfsCid}
                  alt={selected.title}
                  className="h-full w-full"
                  eager
                />
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-ivory transition hover:bg-black/80"
                aria-label="Tutup detail"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6">
              <h2 id="artwork-detail-title" className="font-display text-2xl text-ivory">
                {selected.title}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {selected.artistName} · {selected.medium} · {selected.yearCreated}
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Detail
                  label="imageHash"
                  value={selected.imageHash}
                  onCopy={() => copy(selected.imageHash, "modal-hash")}
                  copied={copied === "modal-hash"}
                />
                <Detail
                  label="ipfsCid"
                  value={selected.ipfsCid}
                  onCopy={() => copy(selected.ipfsCid, "modal-cid")}
                  copied={copied === "modal-cid"}
                />
                <Detail
                  label="owner"
                  value={selected.owner}
                  onCopy={() => copy(selected.owner, "modal-owner")}
                  copied={copied === "modal-owner"}
                />
                <Detail label="Didaftarkan" value={formatTimestamp(selected.timestamp)} mono={false} />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={getIpfsUrls(selected.ipfsCid)[0] || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="ghost-btn !px-3 !py-2 text-xs"
                >
                  Buka di gateway IPFS <ExternalIcon />
                </a>
                {explorerAddressUrl(selected.owner, chainId) && (
                  <a
                    href={explorerAddressUrl(selected.owner, chainId)}
                    target="_blank"
                    rel="noreferrer"
                    className="ghost-btn !px-3 !py-2 text-xs"
                  >
                    Lihat owner di Etherscan <ExternalIcon />
                  </a>
                )}
              </div>

              <p className="mt-4 text-[11px] leading-relaxed text-muted">
                Status “Registered” berarti file ini tercatat oleh wallet tersebut pada waktu tersebut.
                KanvasChain bukan pengelola hak cipta dan tidak membuktikan bahwa pendaftar adalah pembuat
                asli.
              </p>

              <p className="mt-3 font-mono text-[11px] text-muted">
                {truncateAddress(selected.owner)} · block data dari chain {chainId ?? "—"}
              </p>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}