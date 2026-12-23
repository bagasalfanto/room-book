"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { FormField } from "@/components/form-field";
import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Errors = Partial<Record<"name" | "password" | "repeat", string>>;

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string>();
  const [errors, setErrors] = useState<Errors>({});

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const name = values.name.trim();
    const { password, repeat } = values;

    const invalid: Errors = {};
    if (!name) invalid.name = "Isi nama lengkap.";
    if (password && password.length < 8) invalid.password = "Kata sandi minimal 8 karakter.";
    if (password.length > 128) invalid.password = "Kata sandi maksimal 128 karakter.";
    if (repeat !== password) invalid.repeat = "Kata sandi tidak sama.";
    setErrors(invalid);
    setError(undefined);
    setSaved(false);
    const [first] = Object.keys(invalid);
    if (first) return form.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();

    setBusy(true);
    try {
      // API mewajibkan email walau tidak diubah.
      await api(`/users/${user?.id}`, {
        method: "PUT",
        body: { name, email: user?.email, password: password || undefined },
      });
      await refresh();
      form.querySelectorAll<HTMLInputElement>("[type=password]").forEach((input) => (input.value = ""));
      setSaved(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Profil" />
      <form onSubmit={submit} noValidate className="max-w-lg space-y-6">
        <FormField label="Nama lengkap" error={errors.name}>
          {(field) => <Input {...field} name="name" autoComplete="name" defaultValue={user?.name} />}
        </FormField>
        <FormField label="Email (tidak bisa diubah)">
          {(field) => (
            <Input {...field} type="email" autoComplete="username" value={user?.email} readOnly className="bg-muted" />
          )}
        </FormField>
        <section className="space-y-4">
          <div>
            <h2>Ganti kata sandi</h2>
            <p className="text-muted-foreground">Kosongkan jika tidak ingin mengganti.</p>
          </div>
          <div className="grid items-start gap-x-4 gap-y-6 sm:grid-cols-2">
            <FormField label="Kata sandi baru" error={errors.password}>
              {(field) => <Input {...field} name="password" type="password" autoComplete="new-password" />}
            </FormField>
            <FormField label="Ulangi kata sandi baru" error={errors.repeat}>
              {(field) => <Input {...field} name="repeat" type="password" autoComplete="new-password" />}
            </FormField>
          </div>
        </section>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? "Menyimpan…" : "Simpan"}
          </Button>
          <p role="status" className="text-approved">
            {saved && "Profil berhasil disimpan."}
          </p>
        </div>
      </form>
    </>
  );
}
