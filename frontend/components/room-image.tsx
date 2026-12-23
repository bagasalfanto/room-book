import { cn } from "@/lib/utils";

/** "Lab Cloud 301" -> "301", "Kelas B-205" -> "B-205", "Ruang Rapat 1" -> "RR1", "Aula Mini" -> "AM". */
function roomCode(name: string) {
  return (
    name.match(/\S*\d{2,}\S*/)?.[0] ??
    name
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .toUpperCase()
  );
}

/** Pengganti foto: blok warna seperti papan nama di pintu ruangan. Tinggi bisa diubah lewat `className`. */
export function RoomImage({ name, className }: { name: string; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "flex h-32 items-center justify-center overflow-hidden rounded-sm border-b-4 border-secondary bg-primary px-4 font-heading text-4xl font-bold text-primary-foreground",
        className,
      )}
    >
      <span className="truncate">{roomCode(name)}</span>
    </div>
  );
}
