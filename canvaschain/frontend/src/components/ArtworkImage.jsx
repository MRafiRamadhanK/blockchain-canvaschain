import { useEffect, useState } from "react";
import { getIpfsUrls } from "../utils/pinata";
import { ImageIcon } from "./Icons";

export default function ArtworkImage({
  cid,
  alt,
  className = "",
  eager = false,
}) {
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState("loading");
  const urls = getIpfsUrls(cid);

  useEffect(() => {
    setIndex(0);
    setStatus("loading");
  }, [cid]);

  if (!urls.length) {
    return (
      <div className={`grid place-items-center bg-surface-2 text-center ${className}`}>
        <div>
          <ImageIcon className="mx-auto h-5 w-5 text-muted" />
          <p className="mt-1 text-[11px] text-muted">CID tidak valid</p>
        </div>
      </div>
    );
  }

  const src = urls[index];

  return (
    <div className={`relative overflow-hidden bg-surface-2 ${className}`}>
      {status !== "loaded" && <div className="absolute inset-0 animate-pulse bg-surface-2" />}
      <img
        key={src}
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        onLoad={() => setStatus("loaded")}
        onError={() => {
          if (index < urls.length - 1) {
            setStatus("loading");
            setIndex(index + 1);
          } else {
            setStatus("failed");
          }
        }}
        className={`h-full w-full object-cover transition-opacity ${
          status === "loaded" ? "opacity-100" : "opacity-0"
        }`}
      />
      {status === "failed" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-surface/90 p-3 text-center">
          <ImageIcon className="h-5 w-5 text-muted" />
          <p className="text-[10px] text-muted">Gambar tidak dapat dimuat</p>
        </div>
      )}
    </div>
  );
}