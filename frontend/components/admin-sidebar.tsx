"use client";

import { usePathname } from "next/navigation";
import { NavLink } from "@/components/nav-link";

const items = [
  ["/admin/ruangan", "Ruangan"],
  ["/admin/pengguna", "Pengguna"],
  ["/admin/persetujuan", "Persetujuan"],
];

/** Kolom di kiri; di layar kecil menjadi baris di atas isi halaman. */
export function AdminSidebar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Admin"
      className="flex gap-1 overflow-x-auto rounded-md border bg-card p-1 md:w-52 md:shrink-0 md:flex-col md:self-start"
    >
      {items.map(([href, label]) => (
        <NavLink key={href} href={href} active={pathname === href}>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
