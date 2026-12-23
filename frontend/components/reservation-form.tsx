"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, errorMessage, type Room } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { FormField } from "@/components/form-field";
import { RoomDetails } from "@/components/room-card";
import { RoomImage } from "@/components/room-image";
import { ScheduleFields, scheduleErrors, type Schedule } from "@/components/schedule-fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

type Errors = Partial<Schedule & Record<"room_id" | "purpose", string>>;

export function ReservationFormSkeleton() {
  return (
    <div role="status" className="grid gap-8 lg:grid-cols-3">
      <span className="sr-only">Memuat…</span>
      <Skeleton className="h-52" />
      <Skeleton className="h-96 lg:col-span-2" />
    </div>
  );
}

/** Dengan `id` mengubah reservasi itu, tanpa `id` membuat yang baru. */
export function ReservationForm({
  id,
  initial,
}: {
  id?: string;
  initial: Schedule & { room_id: string; purpose: string };
}) {
  const router = useRouter();
  const rooms = useApi<Room[]>("/rooms");
  const [roomId, setRoomId] = useState(initial.room_id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [errors, setErrors] = useState<Errors>({});

  const cancelHref = id ? "/reservasi" : "/ruangan";

  if (rooms.error) return <ErrorState message={rooms.error.message} onRetry={rooms.reload} />;
  if (!rooms.data) return <ReservationFormSkeleton />;

  // Admin juga menerima ruangan nonaktif.
  const activeRooms = rooms.data.filter((r) => r.is_active);
  if (activeRooms.length === 0) {
    return (
      <EmptyState
        title="Belum ada ruangan yang bisa dipesan"
        description="Hubungi admin untuk menambahkan atau mengaktifkan ruangan."
        action={
          <Button asChild variant="outline">
            <Link href={cancelHref}>Kembali</Link>
          </Button>
        }
      />
    );
  }

  const room = activeRooms.find((r) => r.id === roomId);
  const roomError = id
    ? "Ruangan reservasi ini sudah nonaktif atau dihapus. Pilih ruangan lain."
    : errors.room_id;

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { date, start, end, purpose } = Object.fromEntries(new FormData(form)) as Record<string, string>;

    // Urutannya sama dengan di layar, supaya fokus pindah ke error paling atas.
    const invalid: Errors = room ? {} : { room_id: "Pilih ruangan." };
    Object.assign(invalid, scheduleErrors({ date, start, end }));
    const { length } = purpose.trim();
    if (length < 3 || length > 200) invalid.purpose = `Isi keperluan 3-200 karakter (sekarang ${length}).`;
    setErrors(invalid);
    setError(undefined);
    const [first] = Object.keys(invalid);
    if (first) return form.querySelector<HTMLElement>(`[name=${first}]`)?.focus();

    setBusy(true);
    try {
      await api(id ? `/reservations/${id}` : "/reservations", {
        method: id ? "PUT" : "POST",
        body: { room_id: roomId, date, start_time: start, end_time: end, purpose },
      });
      router.push("/reservasi");
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-3">
      <div className="space-y-3">
        {room ? (
          <>
            <RoomImage name={room.name} className="h-32 lg:h-52" />
            <h2 className="wrap-anywhere">{room.name}</h2>
            <RoomDetails room={room} />
          </>
        ) : (
          <p className="flex h-32 items-center justify-center rounded-sm border bg-card px-4 text-center text-muted-foreground lg:h-52">
            Pilih ruangan untuk melihat detailnya.
          </p>
        )}
      </div>
      <form onSubmit={submit} noValidate className="space-y-6 lg:col-span-2">
        <FormField label="Ruangan" error={room ? undefined : roomError}>
          {(field) => (
            <NativeSelect
              {...field}
              name="room_id"
              value={room?.id ?? ""}
              onChange={(event) => setRoomId(event.target.value)}
            >
              <NativeSelectOption value="" disabled>
                Pilih ruangan
              </NativeSelectOption>
              {activeRooms.map((r) => (
                <NativeSelectOption key={r.id} value={r.id}>
                  {r.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
        </FormField>
        <div className="grid grid-cols-2 items-start gap-x-4 gap-y-6 sm:grid-cols-4">
          <ScheduleFields defaults={initial} errors={errors} />
        </div>
        <FormField label="Keperluan" error={errors.purpose}>
          {(field) => (
            <Textarea
              {...field}
              name="purpose"
              defaultValue={initial.purpose}
              placeholder="Praktikum komputasi awan"
            />
          )}
        </FormField>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {id && (
          <p className="text-muted-foreground">
            Setelah disimpan, reservasi kembali berstatus Menunggu dan perlu disetujui admin lagi.
          </p>
        )}
        <div className="flex gap-4">
          <Button asChild variant="outline" size="lg" className="flex-1">
            <Link href={cancelHref}>Batal</Link>
          </Button>
          <Button type="submit" size="lg" className="flex-1" disabled={busy}>
            {busy ? "Memproses…" : id ? "Simpan perubahan" : "Kirim reservasi"}
          </Button>
        </div>
      </form>
    </div>
  );
}
