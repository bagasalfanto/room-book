"use client";

import Link from "next/link";
import { api, type Reservation } from "@/lib/api";
import { formatDate, hasEnded, hasStarted } from "@/lib/date";
import { useApi } from "@/lib/use-api";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { PageHeader } from "@/components/page-header";
import { TableSkeleton } from "@/components/skeletons";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const isActive = (r: Reservation) => r.status === "pending" || r.status === "approved";
const isUpcoming = (r: Reservation) => isActive(r) && !hasEnded(r);
const byStart = (a: Reservation, b: Reservation) =>
  `${a.date} ${a.start_time}`.localeCompare(`${b.date} ${b.start_time}`);

export default function ReservationsPage() {
  const { data, error, reload } = useApi<Reservation[]>("/reservations");

  function content(rows: Reservation[] | undefined, empty: React.ReactNode) {
    if (error) return <ErrorState message={error.message} onRetry={reload} />;
    if (!rows) return <TableSkeleton />;
    return rows.length ? <ReservationTable rows={rows} onCancelled={reload} /> : empty;
  }

  return (
    <Tabs defaultValue="mendatang" className="gap-0">
      <PageHeader
        title="Reservasi saya"
        action={
          <TabsList>
            <TabsTrigger value="mendatang">Mendatang</TabsTrigger>
            <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
          </TabsList>
        }
      />
      <TabsContent value="mendatang">
        {content(
          data?.filter(isUpcoming).sort(byStart),
          <EmptyState
            title="Belum ada reservasi mendatang"
            description="Cari ruangan yang kosong, lalu ajukan reservasi."
            action={
              <Button asChild>
                <Link href="/ruangan">Cari ruangan</Link>
              </Button>
            }
          />,
        )}
      </TabsContent>
      <TabsContent value="riwayat">
        {content(
          data?.filter((r) => !isUpcoming(r)).sort((a, b) => byStart(b, a)),
          <EmptyState
            title="Riwayat masih kosong"
            description="Reservasi yang sudah selesai, ditolak, atau dibatalkan tampil di sini."
          />,
        )}
      </TabsContent>
    </Tabs>
  );
}

function ReservationTable({ rows, onCancelled }: { rows: Reservation[]; onCancelled: () => void }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Ruangan</TableHead>
          <TableHead>Tanggal</TableHead>
          <TableHead>Jam</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => {
          const time = `${r.start_time}-${r.end_time}`;
          const summary = `${r.room_name}, ${formatDate(r.date)}, ${time}`;
          return (
            <TableRow key={r.id}>
              <TableCell className="font-medium">{r.room_name}</TableCell>
              <TableCell>{formatDate(r.date)}</TableCell>
              <TableCell>{time}</TableCell>
              <TableCell>
                <StatusBadge status={r.status} />
              </TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <DetailDialog reservation={r} time={time} label={`Detail reservasi ${summary}`} />
                  {isActive(r) && !hasStarted(r) && (
                    <>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/reservasi/${r.id}/ubah`} aria-label={`Ubah reservasi ${summary}`}>
                          Ubah
                        </Link>
                      </Button>
                      <ConfirmDialog
                        trigger={
                          <Button variant="outline" size="sm" aria-label={`Batalkan reservasi ${summary}`}>
                            Batalkan
                          </Button>
                        }
                        title="Batalkan reservasi?"
                        description={`${summary}. Reservasi yang dibatalkan tidak bisa diaktifkan lagi.`}
                        confirmLabel="Batalkan reservasi"
                        onConfirm={() => api(`/reservations/${r.id}`, { method: "DELETE" }).then(onCancelled)}
                      />
                    </>
                  )}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function DetailDialog({ reservation: r, time, label }: { reservation: Reservation; time: string; label: string }) {
  const fields = [
    ["Ruangan", r.room_name],
    ["Tanggal", formatDate(r.date, "long")],
    ["Jam", time],
    ["Status", <StatusBadge key="status" status={r.status} />],
    ["Keperluan", r.purpose],
  ];
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" aria-label={label}>
          Detail
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Detail reservasi</DialogTitle>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3">
          {fields.map(([name, value], i) => (
            <div key={i} className="contents">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="wrap-anywhere whitespace-pre-line">{value}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
