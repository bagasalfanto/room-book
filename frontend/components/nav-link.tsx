"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Link navigasi untuk Navbar dan AdminSidebar. */
export function NavLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <Link
      href={href}
      aria-current={active ? (pathname === href ? "page" : "true") : undefined}
      className={cn(
        "rounded-md px-2.5 py-2 font-heading font-semibold whitespace-nowrap",
        active ? "bg-primary text-primary-foreground" : "hover:bg-muted",
      )}
    >
      {children}
    </Link>
  );
}
