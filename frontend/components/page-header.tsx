/** Judul halaman (h1) dengan aksi opsional di kanan, misalnya tombol atau tab. */
export function PageHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <h1>{title}</h1>
      {action}
    </div>
  );
}
