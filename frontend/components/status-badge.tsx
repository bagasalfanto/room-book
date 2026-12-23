import type { ReservationStatus } from "@/lib/api";
import { Badge } from "@/components/ui/badge";

const statuses = {
  pending: ["Menunggu", "bg-pending-bg text-pending"],
  approved: ["Disetujui", "bg-approved-bg text-approved"],
  rejected: ["Ditolak", "bg-rejected-bg text-rejected"],
  cancelled: ["Dibatalkan", "bg-cancelled-bg text-cancelled"],
  kosong: ["Kosong", "bg-approved-bg text-approved"],
  terpakai: ["Terpakai", "bg-cancelled-bg text-cancelled"],
} as const;

export function StatusBadge({ status }: { status: ReservationStatus | "kosong" | "terpakai" }) {
  const [label, className] = statuses[status];
  return <Badge className={className}>{label}</Badge>;
}
