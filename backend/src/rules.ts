import type { Reservation } from "./data.ts";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// ---------- Waktu WIB ----------

// Server EC2 memakai UTC, jadi zona waktu harus disebut.
// Hasilnya "YYYY-MM-DD HH:mm", bisa dibandingkan langsung sebagai teks.
export function nowWib(): string {
  return new Date().toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" }).slice(0, 16);
}

export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

export function hasStarted(r: Pick<Reservation, "date" | "start_time">): boolean {
  return `${r.date} ${r.start_time}` <= nowWib();
}

// ---------- Aturan reservasi ----------

type Schedule = Pick<Reservation, "date" | "start_time" | "end_time">;

export function isActive(r: Reservation): boolean {
  return r.status === "pending" || r.status === "approved";
}

export function isActiveAndUnfinished(r: Reservation): boolean {
  return isActive(r) && `${r.date} ${r.end_time}` > nowWib();
}

// Mencari reservasi aktif yang bentrok. ignoreId dipakai saat mengubah reservasi,
// supaya tidak bentrok dengan dirinya sendiri.
export function findConflict(list: Reservation[], roomId: string, wanted: Schedule, ignoreId?: string) {
  return list.find(
    (r) =>
      r.id !== ignoreId &&
      r.room_id === roomId &&
      r.date === wanted.date &&
      isActive(r) &&
      // Tanpa "=", sehingga 09:00-11:00 dan 11:00-13:00 tidak bentrok.
      wanted.start_time < r.end_time &&
      wanted.end_time > r.start_time,
  );
}

// ---------- Validasi input ----------

export function parseText(value: unknown, label: string, min: number, max: number): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length < min || text.length > max) {
    throw new HttpError(400, `${label} harus berupa teks ${min}-${max} karakter.`);
  }
  return text;
}

export function parseEmail(value: unknown): string {
  const email = parseText(value, "Email", 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, "Format email tidak benar.");
  }
  return email;
}

// Tidak di-trim: spasi boleh menjadi bagian kata sandi.
export function parsePassword(value: unknown): string {
  if (typeof value !== "string" || value.length < 8 || value.length > 128) {
    throw new HttpError(400, "Kata sandi harus 8-128 karakter.");
  }
  return value;
}

export function parseSchedule(date: unknown, start: unknown, end: unknown): Schedule {
  if (typeof date !== "string" || !isRealDate(date)) {
    throw new HttpError(400, "Tanggal tidak benar. Gunakan format YYYY-MM-DD.");
  }
  if (!isTime(start) || !isTime(end)) {
    throw new HttpError(400, "Jam tidak benar. Gunakan format HH:mm.");
  }
  if (start >= end) {
    throw new HttpError(400, "Jam mulai harus sebelum jam selesai.");
  }
  if (hasStarted({ date, start_time: start })) {
    throw new HttpError(400, "Waktu mulai sudah lewat.");
  }
  return { date, start_time: start, end_time: end };
}

function isTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

// JavaScript bisa menggeser 2026-02-30 menjadi 2 Maret, jadi hasilnya dicocokkan lagi.
function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}
