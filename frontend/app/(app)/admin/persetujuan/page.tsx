"use client";

import { useState } from "react";
import { api, errorMessage, type Reservation } from "@/lib/api";
import { formatDate, hasStarted } from "@/lib/date";
import { useApi } from "@/lib/use-api";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { PageHeader } from "@/components/page-header";
import { TableSkeleton } from "@/components/skeletons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const startsAt = (r: Reservation) => `${r.date} ${r.start_time}`;

export default function ApprovalsPage() {
  const { data, error, reload } = useApi<Reservation[]>("/reservations?scope=all&status=pending");
  const [failure, setFailure] = useState<string>();
  // Tombol terkunci sampai data baru datang, supaya baris yang sudah diputuskan tidak bisa diklik lagi.
  const [lockedData, setLockedData] = useState<Reservation[]>();
  const locked = lockedData === data;

  // Tidak melempar error: daftar dimuat ulang, jadi dialog di baris itu bisa hilang bersama pesannya.
  async function decide(r: Reservation, status: "approved" | "rejected") {
    setLockedData(data);
    setFailure(undefined);
    try {
      await api(`/reservations/${r.id}/status`, { method: "PATCH", body: { status } });
    } catch (e) {
      setFailure(`Reservasi ${r.room_name} oleh ${r.user_name} gagal diproses. ${errorMessage(e)}`);
    }
    reload();
  }

  function retry() {
    setFailure(undefined);
    reload();
  }

  return (
    <>
      <PageHeader title="Reservasi menunggu" />
      {failure && !error && (
        <Alert variant="destructive" className="sticky top-4 z-10 mb-6">
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      )}
      {error ? (
        <ErrorState message={error.message} onRetry={retry} />
      ) : !data ? (
        <TableSkeleton />
      ) : data.length === 0 ? (
        <EmptyState
          title="Tidak ada reservasi yang menunggu"
          description="Reservasi baru dari pengguna akan muncul di sini untuk disetujui atau ditolak."
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pemesan</TableHead>
                <TableHead>Ruangan</TableHead>
                <TableHead>Tanggal & jam</TableHead>
                <TableHead>Keperluan</TableHead>
                <TableHead>Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...data]
                .sort((a, b) => startsAt(a).localeCompare(startsAt(b)))
                .map((r) => {
                  const late = hasStarted(r);
                  const label = `${r.room_name} oleh ${r.user_name}, ${formatDate(r.date)} ${r.start_time}`;
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="min-w-32 wrap-anywhere whitespace-normal">{r.user_name}</TableCell>
                      <TableCell className="min-w-32 wrap-anywhere whitespace-normal">{r.room_name}</TableCell>
                      <TableCell>
                        {formatDate(r.date)}
                        <br />
                        {r.start_time}-{r.end_time}
                        {late && <p className="font-medium text-pending">Lewat waktu</p>}
                      </TableCell>
                      <TableCell className="min-w-48 wrap-anywhere whitespace-normal">{r.purpose}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          {!late && (
                            <Button
                              size="sm"
                              aria-label={`Setujui ${label}`}
                              disabled={locked}
                              onClick={() => decide(r, "approved")}
                            >
                              Setujui
                            </Button>
                          )}
                          <ConfirmDialog
                            trigger={
                              <Button variant="outline" size="sm" aria-label={`Tolak ${label}`} disabled={locked}>
                                Tolak
                              </Button>
                            }
                            title="Tolak reservasi ini?"
                            description={`${label}. Reservasi yang sudah ditolak tidak bisa disetujui lagi.`}
                            confirmLabel="Tolak reservasi"
                            onConfirm={() => decide(r, "rejected")}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
          <p className="mt-3 text-sm text-muted-foreground">
            Keputusan langsung terlihat oleh Pemilik di halaman Reservasi saya.
          </p>
        </>
      )}
    </>
  );
}
