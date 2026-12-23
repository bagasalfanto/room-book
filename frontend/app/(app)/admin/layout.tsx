"use client";

import { redirect } from "next/navigation";
import { AdminSidebar } from "@/components/admin-sidebar";
import { useAuth } from "@/components/auth-provider";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== "admin") redirect("/ruangan");
  return (
    <div className="flex flex-col gap-6 md:flex-row">
      <AdminSidebar />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
