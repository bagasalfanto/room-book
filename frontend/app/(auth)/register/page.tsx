"use client";

import { useState } from "react";
import Link from "next/link";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { FormField } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Errors = Partial<Record<"name" | "email" | "password" | "repeat", string>>;

export default function RegisterPage() {
  const { refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [errors, setErrors] = useState<Errors>({});

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const name = values.name.trim();
    const email = values.email.trim();
    const { password, repeat } = values;

    const invalid: Errors = {};
    if (!name) invalid.name = "Isi nama lengkap.";
    if (!/^\S+@\S+\.\S+$/.test(email)) invalid.email = "Isi email yang benar, misalnya nama@student.ac.id.";
    if (password.length < 8) invalid.password = "Kata sandi minimal 8 karakter.";
    if (repeat !== password) invalid.repeat = "Kata sandi tidak sama.";
    setErrors(invalid);
    setError(undefined);
    const [first] = Object.keys(invalid);
    if (first) return form.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();

    setBusy(true);
    try {
      await api("/auth/register", { method: "POST", body: { name, email, password } });
      await refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-center">Buat akun RoomBook</h1>
      <form onSubmit={submit} noValidate className="mt-8 space-y-6">
        <FormField label="Nama lengkap" error={errors.name}>
          {(field) => <Input {...field} name="name" autoComplete="name" placeholder="Nama mahasiswa / dosen" />}
        </FormField>
        <FormField label="Email" error={errors.email}>
          {(field) => (
            <Input {...field} name="email" type="email" autoComplete="email" placeholder="nama@student.ac.id" />
          )}
        </FormField>
        <div className="grid items-start gap-x-4 gap-y-6 sm:grid-cols-2">
          <FormField label="Kata sandi" error={errors.password}>
            {(field) => <Input {...field} name="password" type="password" autoComplete="new-password" />}
          </FormField>
          <FormField label="Ulangi kata sandi" error={errors.repeat}>
            {(field) => <Input {...field} name="repeat" type="password" autoComplete="new-password" />}
          </FormField>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? "Memproses…" : "Daftar"}
        </Button>
      </form>
      <p className="mt-6 text-center">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-medium text-primary underline underline-offset-4">
          Login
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
