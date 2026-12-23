"use client";

import { useRef, useState } from "react";
import type { AvailableRoom } from "@/lib/api";
import { formatDate } from "@/lib/date";
import { useApi } from "@/lib/use-api";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { FormField } from "@/components/form-field";
import { PageHeader } from "@/components/page-header";
import { RoomCard } from "@/components/room-card";
import { defaultSchedule, ScheduleFields, scheduleErrors, type Schedule } from "@/components/schedule-fields";
import { CardGridSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Search = Schedule & { capacity: string };

export default function RoomsPage() {
  // Pencarian terakhir yang dikirim. Hasil dan tombol Pesan mengikuti ini, bukan isian yang sedang diubah.
  const [search, setSearch] = useState<Search>(() => ({ ...defaultSchedule(), capacity: "" }));
  const [errors, setErrors] = useState<Partial<Search>>({});
  const capacityRef = useRef<HTMLInputElement>(null);
  const { data: rooms, error, loading, reload } = useApi<AvailableRoom[]>(
    `/rooms/available?${new URLSearchParams(search)}`,
  );

  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { date, start, end, capacity } = Object.fromEntries(new FormData(form)) as Search;
    const next = { date, start, end, capacity: capacity.trim() };

    const invalid: Partial<Search> = scheduleErrors(next);
    if (!/^\d{0,5}$/.test(next.capacity)) invalid.capacity = "Isi dengan angka, misalnya 30.";
    setErrors(invalid);
    const [first] = Object.keys(invalid);
    if (first) return form.querySelector<HTMLInputElement>(`[name=${first}]`)?.focus();

    setSearch(next);
    reload(); // Pencarian yang sama tetap mengambil data terbaru.
  }

  function resetCapacity() {
    setSearch({ ...search, capacity: "" });
    setErrors({ ...errors, capacity: undefined });
    if (capacityRef.current) capacityRef.current.value = "";
    capacityRef.current?.focus();
  }

  return (
    <>
      <PageHeader title="Cari ruangan yang kosong" />
      <form
        onSubmit={submit}
        noValidate
        className="mb-8 grid grid-cols-2 items-start gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6"
      >
        <ScheduleFields defaults={search} errors={errors} />
        <FormField label="Kapasitas min." error={errors.capacity} className="col-span-2 lg:col-span-1">
          {(field) => (
            // Bukan type="number": isian seperti "1e" akan terbaca kosong dan lolos tanpa error.
            <Input {...field} ref={capacityRef} name="capacity" inputMode="numeric" placeholder="Contoh: 30" />
          )}
        </FormField>
        {/* sm:mt-6 = tinggi label, supaya tombol sejajar dengan input. */}
        <Button type="submit" disabled={loading} className="col-span-2 sm:mt-6 lg:col-span-1">
          Cari
        </Button>
      </form>

      <h2 className="mb-4">
        {formatDate(search.date, "long")}, {search.start}-{search.end}
      </h2>
      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : !rooms ? (
        <CardGridSkeleton />
      ) : rooms.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => (
            <RoomCard key={room.id} room={room} schedule={search} />
          ))}
        </div>
      ) : search.capacity ? (
        <EmptyState
          title={`Tidak ada ruangan berkapasitas minimal ${Number(search.capacity)}`}
          description="Kurangi kapasitasnya, atau tampilkan semua ruangan."
          action={
            <Button variant="outline" onClick={resetCapacity}>
              Hapus filter kapasitas
            </Button>
          }
        />
      ) : (
        <EmptyState
          title="Belum ada ruangan aktif"
          description="Hubungi admin untuk menambahkan atau mengaktifkan ruangan."
          action={
            <Button variant="outline" onClick={reload}>
              Muat ulang
            </Button>
          }
        />
      )}
    </>
  );
}
