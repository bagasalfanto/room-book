"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import type { Reservation } from "@/lib/api";
import { hasStarted } from "@/lib/date";
import { useApi } from "@/lib/use-api";
import { useAuth } from "@/components/auth-provider";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { PageHeader } from "@/components/page-header";
import { ReservationForm, ReservationFormSkeleton } from "@/components/reservation-form";
import { Button } from "@/components/ui/button";

function NotEditable({ message }: { message: string }) {
  return (
    <EmptyState
      title={message}
      action={
        <Button asChild variant="outline">
          <Link href="/reservasi">Kembali ke Reservasi saya</Link>
        </Button>
      }
    />
  );
}

function EditReservation() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { data, error, reload } = useApi<Reservation>(`/reservations/${id}`);

  if (error) {
    return error.status === 403 || error.status === 404 ? (
      <NotEditable message={error.message} />
    ) : (
      <ErrorState message={error.message} onRetry={reload} />
    );
  }
  if (!data) return <ReservationFormSkeleton />;
  // Admin bisa membuka reservasi orang lain, tetapi hanya Pemilik yang boleh mengubahnya.
  if (data.user_id !== user?.id) return <NotEditable message="Reservasi ini bukan milik Anda." />;
  if (data.status === "rejected" || data.status === "cancelled") {
    return <NotEditable message="Reservasi yang sudah ditolak atau dibatalkan tidak bisa diubah lagi." />;
  }
  if (hasStarted(data)) return <NotEditable message="Reservasi yang sudah mulai tidak bisa diubah." />;

  const { room_id, date, start_time: start, end_time: end, purpose } = data;
  return <ReservationForm id={id} initial={{ room_id, date, start, end, purpose }} />;
}

export default function EditReservationPage() {
  return (
    <>
      <PageHeader title="Ubah reservasi" />
      <EditReservation />
    </>
  );
}
