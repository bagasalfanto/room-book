"use client";

import { useEffect, useState } from "react";
import { api, type User } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { useAuth } from "@/components/auth-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { PageHeader } from "@/components/page-header";
import { TableSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { UserDialog } from "./user-dialog";

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const { data, error, reload } = useApi<User[]>(`/users?q=${encodeURIComponent(query)}`);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Hasil terakhir tetap tampil selama kata pencarian baru dimuat, supaya tabel tidak berkedip.
  const [users, setUsers] = useState<User[]>();
  if (data && data !== users) setUsers(data);

  return (
    <>
      <PageHeader
        title="Data pengguna"
        action={
          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            <label className="w-full sm:w-64">
              <span className="sr-only">Cari nama atau email</span>
              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama / email…"
              />
            </label>
            <UserDialog trigger={<Button>+ Tambah pengguna</Button>} onSaved={reload} />
          </div>
        }
      />
      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : !users ? (
        <TableSkeleton />
      ) : users.length === 0 ? (
        // Tanpa pencarian daftar tidak pernah kosong: admin yang sedang login selalu ada.
        <EmptyState
          title="Tidak ada pengguna yang cocok"
          description="Coba kata lain dari nama atau email, atau kosongkan pencarian untuk melihat semua pengguna."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  {user.name}
                  {user.id === me?.id && <span className="text-muted-foreground"> (Anda)</span>}
                </TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>{user.role}</TableCell>
                <TableCell className="space-x-2">
                  <UserDialog
                    trigger={
                      <Button variant="outline" size="sm" aria-label={`Ubah ${user.name} (${user.email})`}>
                        Ubah
                      </Button>
                    }
                    user={user}
                    onSaved={reload}
                  />
                  {user.id !== me?.id && (
                    <ConfirmDialog
                      trigger={
                        <Button variant="outline" size="sm" aria-label={`Hapus ${user.name} (${user.email})`}>
                          Hapus
                        </Button>
                      }
                      title={`Hapus ${user.name}?`}
                      description={`Akun ${user.email} tidak bisa dipakai lagi. Riwayat reservasinya tetap ada.`}
                      confirmLabel="Hapus pengguna"
                      onConfirm={() => api(`/users/${user.id}`, { method: "DELETE" }).then(reload)}
                    />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
