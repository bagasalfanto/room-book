"use client";

import { redirect } from "next/navigation";
import { AuthPending } from "@/components/auth-pending";
import { useAuth } from "@/components/auth-provider";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (user) redirect("/ruangan"); // juga berlaku setelah login atau daftar berhasil
  if (user === undefined) return <AuthPending />;
  return <main className="mx-auto max-w-md px-4 py-16">{children}</main>;
}
