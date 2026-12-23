"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => unknown }) {
  const [busy, setBusy] = useState(false);

  async function retry() {
    setBusy(true);
    await onRetry();
    setBusy(false);
  }

  return (
    <div role="alert" className="flex flex-col items-center gap-4 rounded-md border bg-card px-4 py-10 text-center">
      <p>{message}</p>
      <Button variant="outline" onClick={retry} disabled={busy}>
        Coba lagi
      </Button>
    </div>
  );
}
