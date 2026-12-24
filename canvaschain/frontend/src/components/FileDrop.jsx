import { useRef, useState } from "react";
import { formatBytes } from "../utils/format";
import { UploadIcon } from "./Icons";

export default function FileDrop({ file, previewUrl, error, onFile, disabled = false }) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    if (disabled) return;
    const dropped = event.dataTransfer?.files?.[0];
    if (dropped) onFile(dropped);
  };

  return (
    <div>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border border-dashed p-4 transition ${
          dragActive
            ? "border-gold bg-gold/10"
            : "border-line bg-surface/40 hover:border-gold/40"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="hidden"
          disabled={disabled}
          onChange={(event) => {
            const selected = event.target.files?.[0];
            if (selected) onFile(selected);
            event.target.value = "";
          }}
        />

        {file && previewUrl ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="h-36 w-full shrink-0 overflow-hidden rounded-xl bg-canvas sm:w-36">
              <img src={previewUrl} alt="Pratinjau karya" className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-medium text-ivory">{file.name}</p>
              <p className="mt-1 text-xs text-muted">{formatBytes(file.size)} · siap diproses</p>
              <button
                type="button"
                onClick={openPicker}
                className="mt-3 text-xs font-medium text-gold hover:text-[#fbcb3b]"
              >
                Ganti file
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={openPicker}
            disabled={disabled}
            className="flex w-full flex-col items-center justify-center gap-2 py-8 text-center"
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-canvas text-gold">
              <UploadIcon />
            </span>
            <span className="text-sm font-medium text-ivory">
              Tarik gambar ke sini atau <span className="text-gold">pilih file</span>
            </span>
            <span className="text-xs text-muted">
              JPG, JPEG, PNG, WEBP · maksimal 10 MB
            </span>
          </button>
        )}
      </div>

      {error && <p className="mt-2 text-xs text-red-bright">{error}</p>}
    </div>
  );
}