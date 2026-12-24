"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { NavLink } from "@/components/nav-link";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function handleLogout() {
    setBusy(true);
    setError(undefined);
    try {
      await logout();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  // Membuat reservasi adalah lanjutan dari mencari ruangan (wireframe 4).
  const booking = pathname === "/reservasi/baru";

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/ruangan" className="font-heading text-xl font-bold text-primary">
          RoomBook
        </Link>
        <nav aria-label="Utama" className="order-last flex w-full flex-wrap gap-1 md:order-none md:w-auto">
          <NavLink href="/ruangan" active={pathname === "/ruangan" || booking}>
            Ruangan
          </NavLink>
          <NavLink href="/reservasi" active={pathname.startsWith("/reservasi") && !booking}>
            Reservasi saya
          </NavLink>
          {user?.role === "admin" && (
            <NavLink href="/admin/ruangan" active={pathname.startsWith("/admin")}>
              Admin
            </NavLink>
          )}
          <NavLink href="/tim" active={false}>
            Tim
          </NavLink>
        </nav>
        <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-3">
          <Link
            href="/profil"
            aria-current={pathname === "/profil" ? "page" : undefined}
            className="truncate font-heading font-semibold underline-offset-4 hover:underline aria-[current=page]:text-primary aria-[current=page]:underline"
          >
            Halo, {user?.name}
          </Link>
          <Button variant="outline" onClick={handleLogout} disabled={busy}>
            Keluar
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className="mx-auto max-w-6xl px-4 pb-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </header>
  );
}
