"use client";

import { useAuth } from "@/components/auth-provider";
import { ErrorState } from "@/components/error-state";

/** Tampilan selama sesi diperiksa, atau saat pemeriksaannya gagal. */
export function AuthPending() {
  const { error, refresh } = useAuth();
  return (
    <main className="mx-auto w-full max-w-md px-4 py-16">
      {error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : (
        <p role="status" className="text-center text-muted-foreground">
          Memuat…
        </p>
      )}
    </main>
  );
}
