import { hasStarted, today, tomorrow } from "@/lib/date";
import { FormField } from "@/components/form-field";
import { Input } from "@/components/ui/input";

export type Schedule = { date: string; start: string; end: string };

export const defaultSchedule = (): Schedule => ({ date: tomorrow(), start: "09:00", end: "11:00" });

const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

// JavaScript menggeser 2026-02-30 menjadi 2 Maret, jadi hasilnya dicocokkan lagi.
const isDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) &&
  new Date(value).toISOString().startsWith(value);

/** Pesan error per kolom; objek kosong berarti jadwal benar. */
export function scheduleErrors({ date, start, end }: Schedule) {
  const errors: Partial<Schedule> = {};
  if (!isDate(date)) errors.date = "Isi tanggal yang benar.";
  else if (hasStarted({ date, start_time: isTime(start) ? start : "23:59" }))
    errors.date = "Waktu mulai sudah lewat. Pilih jadwal lain.";
  if (!isTime(start)) errors.start = "Isi jam mulai.";
  if (!isTime(end)) errors.end = "Isi jam selesai.";
  else if (isTime(start) && start >= end) errors.end = "Harus setelah jam mulai.";
  return errors;
}

/** Tanggal, Mulai, dan Selesai untuk grid 4 kolom (2 kolom di layar kecil). */
export function ScheduleFields({ defaults, errors }: { defaults: Schedule; errors: Partial<Schedule> }) {
  return (
    <>
      <FormField label="Tanggal" error={errors.date} className="col-span-2">
        {(field) => (
          // Tanpa `max`, browser menerima tahun 6 digit.
          <Input {...field} name="date" type="date" min={today()} max="9999-12-31" defaultValue={defaults.date} />
        )}
      </FormField>
      <FormField label="Mulai" error={errors.start}>
        {(field) => <Input {...field} name="start" type="time" defaultValue={defaults.start} />}
      </FormField>
      <FormField label="Selesai" error={errors.end}>
        {(field) => <Input {...field} name="end" type="time" defaultValue={defaults.end} />}
      </FormField>
    </>
  );
}
