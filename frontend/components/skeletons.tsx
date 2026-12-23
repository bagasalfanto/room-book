import { Skeleton } from "@/components/ui/skeleton";

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" className="space-y-px overflow-hidden rounded-md border bg-card">
      <span className="sr-only">Memuat…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-14 items-center gap-6 border-b px-4 last:border-b-0">
          <Skeleton className="h-4 flex-2" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 flex-1" />
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">Memuat…</span>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-80" />
      ))}
    </div>
  );
}
