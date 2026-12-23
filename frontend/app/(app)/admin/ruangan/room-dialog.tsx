"use client";

import { useState } from "react";
import { api, errorMessage, type Room } from "@/lib/api";
import { FormField } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type Errors = Partial<Record<"name" | "building" | "capacity" | "facilities", string>>;

/** Form tambah ruangan, atau ubah jika `room` diisi. */
export function RoomDialog({
  trigger,
  room,
  onSaved,
}: {
  trigger: React.ReactElement;
  room?: Room;
  onSaved: () => void;
}) {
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
    const building = values.building.trim();
    const capacity = Number(values.capacity);
    const facilities = values.facilities
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const invalid: Errors = {};
    if (!name) invalid.name = "Isi nama ruangan.";
    if (!building) invalid.building = "Isi gedung.";
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000)
      invalid.capacity = "Isi kapasitas dengan bilangan bulat 1-10000.";
    if (facilities.length > 20 || facilities.some((item) => item.length > 50))
      invalid.facilities = "Maksimal 20 fasilitas, masing-masing maksimal 50 karakter.";
    setErrors(invalid);
    setError(undefined);
    const [first] = Object.keys(invalid);
    if (first) return form.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();

    setBusy(true);
    try {
      await api(room ? `/rooms/${room.id}` : "/rooms", {
        method: room ? "PUT" : "POST",
        body: { name, building, capacity, facilities, is_active: "is_active" in values },
      });
      setOpen(false);
      onSaved();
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
          <DialogTitle>{room ? "Ubah ruangan" : "Tambah ruangan"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-6">
          <FormField label="Nama" error={errors.name}>
            {(field) => (
              <Input {...field} name="name" maxLength={100} defaultValue={room?.name} placeholder="Lab Cloud 301" />
            )}
          </FormField>
          <div className="grid items-start gap-x-4 gap-y-6 sm:grid-cols-2">
            <FormField label="Gedung" error={errors.building}>
              {(field) => (
                <Input {...field} name="building" maxLength={50} defaultValue={room?.building} placeholder="A" />
              )}
            </FormField>
            <FormField label="Kapasitas (orang)" error={errors.capacity}>
              {(field) => (
                <Input {...field} name="capacity" type="number" min={1} max={10000} defaultValue={room?.capacity} />
              )}
            </FormField>
          </div>
          <FormField label="Fasilitas (pisahkan dengan koma)" error={errors.facilities}>
            {(field) => (
              <Input
                {...field}
                name="facilities"
                defaultValue={room?.facilities.join(", ")}
                placeholder="PC, Proyektor, AC"
              />
            )}
          </FormField>
          <FormField
            label="Aktif (menerima reservasi baru)"
            className="flex flex-row-reverse items-center justify-end gap-2 space-y-0"
          >
            {(field) => <Checkbox {...field} name="is_active" defaultChecked={room?.is_active ?? true} />}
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
