"use client";

import { useState } from "react";
import { api, errorMessage, type User } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { FormField } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

type Errors = Partial<Record<"name" | "email" | "password", string>>;

/** Form tambah pengguna, atau ubah jika `user` diisi. */
export function UserDialog({
  trigger,
  user,
  onSaved,
}: {
  trigger: React.ReactElement;
  user?: User;
  onSaved: () => void;
}) {
  const { user: me, refresh } = useAuth();
  const isMe = !!user && user.id === me?.id;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [errors, setErrors] = useState<Errors>({});

  function changeOpen(next: boolean) {
    if (busy) return;
    setError(undefined);
    setErrors({});
    setOpen(next);
  }

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const name = values.name.trim();
    const email = values.email.trim();
    // Pilihan yang nonaktif tidak ikut FormData, jadi role akun sendiri tidak terkirim dan tidak berubah.
    const { password, role } = values;

    const invalid: Errors = {};
    if (!name) invalid.name = "Isi nama.";
    if (!/^\S+@\S+\.\S+$/.test(email)) invalid.email = "Isi email yang benar, misalnya nama@student.ac.id.";
    if (!(user && !password) && (password.length < 8 || password.length > 128))
      invalid.password = "Kata sandi harus 8-128 karakter.";
    setErrors(invalid);
    setError(undefined);
    const [first] = Object.keys(invalid);
    if (first) return form.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();

    setBusy(true);
    try {
      await api(user ? `/users/${user.id}` : "/users", {
        method: user ? "PUT" : "POST",
        body: { name, email, password, role },
      });
      setOpen(false);
      onSaved();
      if (isMe) refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{user ? "Ubah pengguna" : "Tambah pengguna"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-6">
          <FormField label="Nama" error={errors.name}>
            {(field) => <Input {...field} name="name" maxLength={100} autoComplete="off" defaultValue={user?.name} />}
          </FormField>
          <FormField label="Email" error={errors.email}>
            {(field) => (
              <Input
                {...field}
                name="email"
                type="email"
                maxLength={254}
                autoComplete="off"
                defaultValue={user?.email}
                placeholder="nama@student.ac.id"
              />
            )}
          </FormField>
          <FormField
            label={user ? "Kata sandi (kosongkan jika tidak diganti)" : "Kata sandi"}
            error={errors.password}
          >
            {(field) => <Input {...field} name="password" type="password" autoComplete="new-password" />}
          </FormField>
          <FormField label="Role">
            {(field) => (
              <>
                <NativeSelect
                  {...field}
                  name="role"
                  defaultValue={user?.role ?? "user"}
                  disabled={isMe}
                  aria-describedby={isMe ? `${field.id}-hint` : undefined}
                >
                  <NativeSelectOption value="user">user</NativeSelectOption>
                  <NativeSelectOption value="admin">admin</NativeSelectOption>
                </NativeSelect>
                {isMe && (
                  <p id={`${field.id}-hint`} className="text-sm text-muted-foreground">
                    Role akun sendiri tidak bisa diubah, supaya selalu ada admin.
                  </p>
                )}
              </>
            )}
          </FormField>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button type="submit" disabled={busy}>
              {busy ? "Menyimpan…" : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
