"use client";

import { api, type Room } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { PageHeader } from "@/components/page-header";
import { TableSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RoomDialog } from "./room-dialog";

export default function AdminRoomsPage() {
  const { data: rooms, error, reload } = useApi<Room[]>("/rooms");
  const addButton = <RoomDialog trigger={<Button>+ Tambah ruangan</Button>} onSaved={reload} />;

  return (
    <>
      <PageHeader title="Data ruangan" action={addButton} />
      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : !rooms ? (
        <TableSkeleton />
      ) : rooms.length === 0 ? (
        <EmptyState
          title="Belum ada ruangan"
          description="Tambahkan ruangan pertama supaya pengguna bisa mulai membuat reservasi."
          action={addButton}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Gedung</TableHead>
              <TableHead>Kap.</TableHead>
              <TableHead>Aktif</TableHead>
              <TableHead>Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rooms.map((room) => (
              <TableRow key={room.id}>
                <TableCell>{room.name}</TableCell>
                <TableCell>{room.building}</TableCell>
                <TableCell>{room.capacity}</TableCell>
                <TableCell>{room.is_active ? "Ya" : "Tidak"}</TableCell>
                <TableCell className="space-x-2">
                  <RoomDialog
                    trigger={
                      <Button variant="outline" size="sm" aria-label={`Ubah ${room.name}`}>
                        Ubah
                      </Button>
                    }
                    room={room}
                    onSaved={reload}
                  />
                  <ConfirmDialog
                    trigger={
                      <Button variant="outline" size="sm" aria-label={`Hapus ${room.name}`}>
                        Hapus
                      </Button>
                    }
                    title={`Hapus ${room.name}?`}
                    description="Ruangan yang dihapus tidak bisa dikembalikan. Riwayat reservasinya tetap ada."
                    confirmLabel="Hapus ruangan"
                    onConfirm={() => api(`/rooms/${room.id}`, { method: "DELETE" }).then(reload)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
