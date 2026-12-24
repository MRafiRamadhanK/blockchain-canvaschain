import { useCallback, useEffect, useState } from "react";
import { sha256Hex, validateImageFile } from "../utils/hash";

export default function useImageFile() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [hash, setHash] = useState("");
  const [hashing, setHashing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!previewUrl) return undefined;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    if (!file) {
      setHashing(false);
      return undefined;
    }

    let cancelled = false;
    setHashing(true);
    setHash("");

    sha256Hex(file)
      .then((digest) => {
        if (!cancelled) setHash(digest);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "Gagal menghitung hash file.");
        setFile(null);
        setPreviewUrl("");
      })
      .finally(() => {
        if (!cancelled) setHashing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [file]);

  const selectFile = useCallback((next) => {
    setError("");
    if (!next) {
      setFile(null);
      setPreviewUrl("");
      setHash("");
      return;
    }

    const check = validateImageFile(next);
    if (!check.ok) {
      setFile(null);
      setPreviewUrl("");
      setHash("");
      setError(check.error);
      return;
    }

    setFile(next);
    setPreviewUrl(URL.createObjectURL(next));
    setHash("");
  }, []);

  const clear = useCallback(() => {
    setFile(null);
    setPreviewUrl("");
    setHash("");
    setHashing(false);
    setError("");
  }, []);

  return { file, previewUrl, hash, hashing, error, selectFile, clear };
}