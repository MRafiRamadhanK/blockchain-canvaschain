import { useMemo, useRef, useState } from "react";
import { useWeb3 } from "../context/Web3Context";
import useImageFile from "../hooks/useImageFile";
import { describeContractError } from "../utils/contractErrors";
import { getIpfsUrls, uploadToPinata } from "../utils/pinata";
import { explorerTxUrl, truncateAddress } from "../utils/format";
import FileDrop from "../components/FileDrop";
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  ExternalIcon,
} from "../components/Icons";

const MAX_TITLE_LENGTH = 150;
const MAX_ARTIST_LENGTH = 100;
const MAX_MEDIUM_LENGTH = 100;
const CURRENT_YEAR = new Date().getFullYear();

const STEPS = [
  { key: "precheck", label: "Memeriksa registry", detail: "verifyArtwork(imageHash)" },
  { key: "upload", label: "Mengunggah ke IPFS", detail: "Pinata pinning API" },
  { key: "sign", label: "Menunggu tanda tangan MetaMask", detail: "registerArtwork(...) di KanvasChain" },
  { key: "confirm", label: "Mengonfirmasi di blockchain", detail: "Menunggu transaksi ter-mine" },
];

const STEPS_ORDER = ["precheck", "upload", "sign", "confirm"];

function validateForm(form) {
  const errors = {};
  const title = form.title.trim();
  const artist = form.artist.trim();
  const medium = form.medium.trim();
  const year = Number(form.year);

  if (!title) errors.title = "Judul wajib diisi.";
  else if (byteLength(title) > MAX_TITLE_LENGTH) errors.title = `Judul maksimal ${MAX_TITLE_LENGTH} byte.`;

  if (!artist) errors.artist = "Nama seniman wajib diisi.";
  else if (byteLength(artist) > MAX_ARTIST_LENGTH) errors.artist = `Nama seniman maksimal ${MAX_ARTIST_LENGTH} byte.`;

  if (!medium) errors.medium = "Medium wajib diisi.";
  else if (byteLength(medium) > MAX_MEDIUM_LENGTH) errors.medium = `Medium maksimal ${MAX_MEDIUM_LENGTH} byte.`;

  if (!form.year.trim() || !Number.isInteger(year)) errors.year = "Tahun harus bilangan bulat.";
  else if (year < 1 || year > CURRENT_YEAR) errors.year = `Tahun harus antara 1 dan ${CURRENT_YEAR}.`;

  return errors;
}

function SectionTitle({ children, hint }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-3">
      <h2 className="font-display text-lg text-ivory">{children}</h2>
      {hint && <span className="text-[11px] text-muted">{hint}</span>}
    </div>
  );
}

function DetailRow({ label, value, mono = true, link, onCopy, copied }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wider text-muted">{label}</p>
        {link ? (
          <a href={link} target="_blank" rel="noreferrer" className="mt-0.5 block truncate font-mono text-[11px] text-gold hover:underline">
            {value}
          </a>
        ) : (
          <p className={`mt-0.5 truncate ${mono ? "font-mono text-[11px] text-ivory" : "text-xs text-ivory"}`}>
            {value}
          </p>
        )}
      </div>
      {onCopy && (
        <button
          type="button"
          onClick={onCopy}
          className="shrink-0 rounded-lg border border-line px-2 py-1 text-[11px] text-muted transition hover:border-gold/40 hover:text-ivory"
        >
          {copied ? <CheckIcon className="h-3.5 w-3.5 text-emerald-bright" /> : <CopyIcon className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
  );
}

export default function RegisterArtwork({ onNavigate }) {
  const { isConnected, contract, contractIssue, connect, getWriteContract, account, chainId } = useWeb3();
  const { file, previewUrl, hash, hashing, error: hashError, selectFile, clear } = useImageFile();

  const [form, setForm] = useState({
    title: "",
    artist: "",
    medium: "",
    year: String(CURRENT_YEAR),
  });
  const [touched, setTouched] = useState({});
  const [stage, setStage] = useState("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [cid, setCid] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [copied, setCopied] = useState("");

  const cachedCidRef = useRef(new Map());
  const formErrors = useMemo(() => validateForm(form), [form]);
  const isBusy = STEPS_ORDER.includes(stage);

  function handleFile(nextFile) {
    setConfirmation(null);
    setError("");
    setStage("idle");
    setStatusMessage("");
    setCid("");
    setCopied("");
    selectFile(nextFile);
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function touch(field) {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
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

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!file || !hash) {
      setError("Pilih file gambar terlebih dahulu.");
      return;
    }
    if (!isConnected) {
      setError("Hubungkan wallet terlebih dahulu untuk mendaftar karya.");
      return;
    }
    if (!contract) {
      setError(contractIssue || "Kontrak KanvasChain belum tersedia.");
      return;
    }

    const validation = validateForm(form);
    if (Object.keys(validation).length > 0) {
      setTouched({ title: true, artist: true, medium: true, year: true });
      setError("Mohon periksa kembali form metadata.");
      return;
    }

    const trimmed = {
      title: form.title.trim(),
      artist: form.artist.trim(),
      medium: form.medium.trim(),
      year: Number(form.year),
    };

    try {
      setStage("precheck");
      setStatusMessage("Memeriksa apakah hash ini sudah terdaftar...");
      const [exists] = await contract.verifyArtwork(hash);
      if (exists) {
        setStage("idle");
        setError("Karya ini sudah terdaftar di KanvasChain. Pendaftaran duplikat diblokir.");
        return;
      }

      setStage("upload");
      setStatusMessage("Mengunggah file ke IPFS via Pinata...");

      let uploadedCid = cachedCidRef.current.get(hash);
      if (!uploadedCid) {
        uploadedCid = await uploadToPinata(file);
        cachedCidRef.current.set(hash, uploadedCid);
        setCid(uploadedCid);
      }

      setStage("sign");
      setStatusMessage("Menunggu konfirmasi tanda tangan di MetaMask...");

      const writeContract = await getWriteContract();
      const tx = await writeContract.registerArtwork(
        hash,
        uploadedCid,
        trimmed.title,
        trimmed.artist,
        trimmed.medium,
        trimmed.year
      );

      setStage("confirm");
      setStatusMessage("Menunggu transaksi dikonfirmasi di blockchain...");
      const receipt = await tx.wait();

      setStage("success");
      setConfirmation({
        txHash: tx.hash,
        cid: uploadedCid,
        blockNumber: receipt?.blockNumber,
        owner: account,
      });
      window.dispatchEvent(new CustomEvent("kanvaschain:registered"));
      clear();
    } catch (err) {
      setStage("idle");
      setError(describeContractError(err));
    }
  }

  function resetForm() {
    setConfirmation(null);
    setError("");
    setStage("idle");
    setStatusMessage("");
    setCid("");
    setCopied("");
    setTouched({});
    setForm({ title: "", artist: "", medium: "", year: String(CURRENT_YEAR) });
    clear();
  }

  const submitLabel = isBusy
    ? stage === "precheck"
      ? "Memeriksa registry..."
      : stage === "upload"
        ? "Mengunggah ke IPFS..."
        : stage === "sign"
          ? "Menunggu MetaMask..."
          : "Mengonfirmasi..."
    : confirmation
      ? "Terdaftar"
      : !isConnected
        ? "Hubungkan wallet dulu"
        : !contract
          ? "Kontrak belum tersedia"
          : "Register karya";

  const canSubmit =
    Boolean(file && hash && !hashing && !isBusy && !confirmation && isConnected && contract && Object.keys(formErrors).length === 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ivory sm:text-4xl">Register Artwork</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Unggah gambar lukisan, isi metadata, lalu daftarkan hash SHA-256 dan CID IPFS ke KanvasChain.
          Hash dihitung di browser; file hanya dikirim ke IPFS saat mendaftar.
        </p>
      </div>

      {contractIssue && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Kontrak belum siap.</strong> {contractIssue} Deploy KanvasChain di jaringan ini,
            lalu pastikan <span className="font-mono">frontend/src/contracts/KanvasChain.json</span> memuat
            alamatnya.
          </p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <section className="card p-5 sm:p-6">
            <SectionTitle hint="SHA-256 di sisi browser">1. File karya</SectionTitle>
            <FileDrop
              file={file}
              previewUrl={previewUrl}
              error={hashError}
              onFile={handleFile}
              disabled={isBusy}
            />

            {hash && (
              <div className="mt-4 rounded-xl border border-line bg-canvas/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-muted">imageHash</span>
                  <button
                    type="button"
                    onClick={() => copy(hash, "register-hash")}
                    className="inline-flex items-center gap-1 text-[11px] text-muted transition hover:text-ivory"
                  >
                    {copied === "register-hash" ? (
                      <CheckIcon className="h-3.5 w-3.5 text-emerald-bright" />
                    ) : (
                      <CopyIcon className="h-3.5 w-3.5" />
                    )}
                    {copied === "register-hash" ? "Tersalin" : "Salin"}
                  </button>
                </div>
                <p className="mt-1 break-all font-mono text-[11px] leading-relaxed text-ivory">{hash}</p>
              </div>
            )}

            {!hash && !hashing && (
              <p className="mt-3 text-[11px] text-muted">
                Pratinjau dan hash hanya di browser. File tidak dikirim ke server apa pun sebelum mendaftar.
              </p>
            )}
          </section>

          <section className="card p-5 sm:p-6">
            <form id="register-form" onSubmit={handleSubmit} className="space-y-4">
              <SectionTitle hint="trim otomatis">2. Metadata karya</SectionTitle>

              <div>
                <label className="label" htmlFor="title">
                  Title
                </label>
                <input
                  id="title"
                  className="input"
                  value={form.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  placeholder="Judul lukisan"
                  maxLength={MAX_TITLE_LENGTH}
                  aria-invalid={Boolean(formErrors.title && touched.title)}
                  onBlur={() => touch("title")}
                  disabled={isBusy}
                />
                {formErrors.title && touched.title && <p className="mt-1 text-xs text-red-bright">{formErrors.title}</p>}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="artist">
                    Artist Name
                  </label>
                  <input
                    id="artist"
                    className="input"
                    value={form.artist}
                    onChange={(event) => updateField("artist", event.target.value)}
                    placeholder="Nama seniman"
                    maxLength={MAX_ARTIST_LENGTH}
                    aria-invalid={Boolean(formErrors.artist && touched.artist)}
                    onBlur={() => touch("artist")}
                    disabled={isBusy}
                  />
                  {formErrors.artist && touched.artist && <p className="mt-1 text-xs text-red-bright">{formErrors.artist}</p>}
                </div>

                <div>
                  <label className="label" htmlFor="year">
                    Year Created
                  </label>
                  <input
                    id="year"
                    type="number"
                    min={1}
                    max={CURRENT_YEAR}
                    className="input"
                    value={form.year}
                    onChange={(event) => updateField("year", event.target.value)}
                    aria-invalid={Boolean(formErrors.year && touched.year)}
                    onBlur={() => touch("year")}
                    disabled={isBusy}
                  />
                  {formErrors.year && touched.year && <p className="mt-1 text-xs text-red-bright">{formErrors.year}</p>}
                </div>
              </div>

              <div>
                <label className="label" htmlFor="medium">
                  Medium
                </label>
                <input
                  id="medium"
                  className="input"
                  value={form.medium}
                  onChange={(event) => updateField("medium", event.target.value)}
                  placeholder="Oil on Canvas / Digital Painting"
                  maxLength={MAX_MEDIUM_LENGTH}
                  aria-invalid={Boolean(formErrors.medium && touched.medium)}
                  onBlur={() => touch("medium")}
                  disabled={isBusy}
                />
                {formErrors.medium && touched.medium && <p className="mt-1 text-xs text-red-bright">{formErrors.medium}</p>}
              </div>
            </form>
          </section>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <section className="card p-5 sm:p-6">
            <SectionTitle>3. Registrasi</SectionTitle>

            <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200/90">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                File asli akan tersimpan <strong>publik dan permanen di IPFS</strong> dalam resolusi asli,
                sehingga dapat dilihat dan diunduh siapa pun. Hash dibuat dari file asli ini.
              </p>
            </div>

            {confirmation ? (
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/5 p-4">
                <div className="flex items-center gap-2 text-emerald-bright">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald/15">
                    <CheckIcon className="h-4 w-4" />
                  </span>
                  <h3 className="text-sm font-semibold">Karya berhasil didaftarkan</h3>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Bukti keberadaan kini permanen di KanvasChain.
                </p>

                <div className="mt-4 space-y-3 border-t border-emerald-400/10 pt-4">
                  <DetailRow
                    label="txHash"
                    value={confirmation.txHash}
                    link={chainId === 11155111 ? explorerTxUrl(confirmation.txHash, chainId) : undefined}
                    onCopy={() => copy(confirmation.txHash, "tx-hash")}
                    copied={copied === "tx-hash"}
                  />
                  <DetailRow
                    label="ipfsCid"
                    value={confirmation.cid}
                    onCopy={() => copy(confirmation.cid, "cid")}
                    copied={copied === "cid"}
                  />
                  <a
                    href={getIpfsUrls(confirmation.cid)[0] || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-gold hover:underline"
                  >
                    Buka gambar di gateway IPFS <ExternalIcon className="h-3 w-3" />
                  </a>
                  <div className="flex items-center justify-between gap-3 text-[11px]">
                    <span className="text-muted">Block</span>
                    <span className="font-mono text-ivory">{confirmation.blockNumber ?? "—"}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-[11px]">
                    <span className="text-muted">Owner</span>
                    <span className="font-mono text-ivory">{truncateAddress(confirmation.owner)}</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate("registry")}
                    className="gold-btn w-full"
                  >
                    Lihat di Public Registry <ArrowRightIcon />
                  </button>
                  <button type="button" onClick={resetForm} className="ghost-btn w-full">
                    Daftarkan karya lain
                  </button>
                </div>
              </div>
            ) : (
              <>
                {stage !== "idle" && !error && (
                  <ol className="space-y-2">
                    {STEPS.map((step, index) => {
                      const state =
                        stage === "success"
                          ? "done"
                          : STEPS_ORDER.indexOf(stage) > index
                            ? "done"
                            : STEPS_ORDER.indexOf(stage) === index
                              ? "active"
                              : "idle";
                      return (
                        <li key={step.key} className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] ${
                              state === "done"
                                ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-bright"
                                : state === "active"
                                  ? "border-gold/60 bg-gold/10 text-gold"
                                  : "border-line bg-surface text-muted"
                            }`}
                          >
                            {state === "done" ? <CheckIcon className="h-3 w-3" /> : index + 1}
                          </span>
                          <span>
                            <span className={`block text-xs ${state === "idle" ? "text-muted" : "text-ivory"}`}>
                              {step.label}
                            </span>
                            <span className="block text-[10px] text-muted">{step.detail}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}

                {statusMessage && stage !== "idle" && (
                  <p className="mt-3 text-[11px] text-muted">{statusMessage}</p>
                )}

                {error && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-xs text-red-bright">
                    <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  form="register-form"
                  disabled={!canSubmit}
                  className="gold-btn mt-4 w-full"
                >
                  {submitLabel}
                </button>

                {!isConnected && (
                  <p className="mt-2 text-[11px] text-muted">
                    Belum terhubung.{" "}
                    <button type="button" onClick={connect} className="text-gold underline">
                      Connect Wallet
                    </button>{" "}
                    untuk mendaftar. Tab Verify Authenticity dan Public Registry tetap bisa dipakai tanpa wallet.
                  </p>
                )}

                {isConnected && !contract && (
                  <p className="mt-2 text-[11px] text-amber-300">
                    {contractIssue || "Alamat kontrak belum terdeploy di jaringan ini."}
                  </p>
                )}

                {isConnected && contract && (
                  <p className="mt-2 text-[11px] text-muted">
                    {hashing
                      ? "Menghitung SHA-256..."
                      : "Hash dihitung di browser. File hanya diunggah ke IPFS saat tombol Register ditekan."}
                  </p>
                )}

                {cid && !confirmation && (
                  <p className="mt-2 text-[11px] text-emerald-bright/90">
                    CID IPFS sudah di-cache untuk file ini; retry Step 2 tidak akan mengunggah ulang.
                  </p>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

