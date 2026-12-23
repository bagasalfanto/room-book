import type { Reservation } from "@/lib/api";

// "sv-SE" menghasilkan "YYYY-MM-DD HH:mm", sama dengan format API sehingga bisa dibandingkan sebagai teks.
const wib = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const nowWib = () => wib.format(new Date());

/** Tanggal hari ini di WIB, "YYYY-MM-DD". */
export const today = () => nowWib().slice(0, 10);

/** Tanggal besok di WIB, "YYYY-MM-DD". WIB tidak mengenal DST, jadi +24 jam selalu tepat. */
export const tomorrow = () => wib.format(Date.now() + 86_400_000).slice(0, 10);

/** Jam sekarang di WIB, "HH:mm". */
export const currentTime = () => nowWib().slice(11);

/** "2026-12-20" menjadi "Min, 20 Des 2026"; dengan "long" menjadi "Minggu, 20 Desember 2026". */
export function formatDate(date: string, style: "short" | "long" = "short") {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    weekday: style,
    day: "numeric",
    month: style,
    year: "numeric",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** Waktu mulai sudah tiba atau lewat. */
export const hasStarted = (r: Pick<Reservation, "date" | "start_time">) => `${r.date} ${r.start_time}` <= nowWib();

/** Waktu selesai sudah tiba atau lewat. */
export const hasEnded = (r: Pick<Reservation, "date" | "end_time">) => `${r.date} ${r.end_time}` <= nowWib();
