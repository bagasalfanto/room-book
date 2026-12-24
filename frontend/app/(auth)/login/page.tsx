"use client";

import { useState } from "react";
import Link from "next/link";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { FormField } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const { refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    if (!email.trim() || !password) return setError("Isi email dan kata sandi.");

    setBusy(true);
    setError(undefined);
    try {
      await api("/auth/login", { method: "POST", body: { email: email.trim(), password } });
      await refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-center text-primary">RoomBook</h1>
      <p className="mt-1 text-center text-muted-foreground">Reservasi ruangan kampus</p>
      <form onSubmit={submit} noValidate className="mt-8 space-y-6">
        <FormField label="Email">
          {(field) => (
            <Input {...field} name="email" type="email" autoComplete="email" placeholder="nama@student.ac.id" />
          )}
        </FormField>
        <FormField label="Kata sandi">
          {(field) => <Input {...field} name="password" type="password" autoComplete="current-password" />}
        </FormField>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? "Memproses…" : "Login"}
        </Button>
      </form>
      <p className="mt-6 text-center">
        Belum punya akun?{" "}
        <Link href="/register" className="font-medium text-primary underline underline-offset-4">
          Daftar di sini
        </Link>
      </p>
      <p className="mt-2 text-center">
        <Link href="/tim" className="font-medium text-primary underline underline-offset-4">
          Tim RoomBook
        </Link>
      </p>
      {error && (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </>
  );
}
