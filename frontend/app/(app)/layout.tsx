"use client";

import { redirect } from "next/navigation";
import { AuthPending } from "@/components/auth-pending";
import { useAuth } from "@/components/auth-provider";
import { Navbar } from "@/components/navbar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (user === null) redirect("/login");
  if (!user) return <AuthPending />;
  return (
    <>
      <Navbar />
      <main tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 outline-none">{children}</main>
    </>
  );
}
