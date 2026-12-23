"use client";

import { useEffect, useState } from "react";
import { api, type ApiError } from "@/lib/api";

/**
 * GET dengan keadaan memuat/error. Ganti `path` untuk memuat data lain; jawaban dari path lama diabaikan.
 * `reload()` memuat ulang tanpa menghilangkan data yang sedang tampil.
 */
export function useApi<T>(path: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ path: string; data?: T; error?: ApiError }>();

  useEffect(() => {
    let stale = false;
    api<T>(path).then(
      (data) => !stale && setResult({ path, data }),
      (error: ApiError) => !stale && setResult({ path, error }),
    );
    return () => {
      stale = true;
    };
  }, [path, attempt]);

  const current = result?.path === path ? result : undefined;
  return {
    data: current?.data,
    error: current?.error,
    loading: !current,
    reload() {
      if (current?.error) setResult(undefined);
      setAttempt((n) => n + 1);
    },
  };
}
