import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <h1>Halaman tidak ditemukan</h1>
      <p className="text-muted-foreground">Alamatnya salah atau halaman ini sudah dipindahkan.</p>
      <Button asChild>
        <Link href="/ruangan">Ke halaman Ruangan</Link>
      </Button>
    </main>
  );
}
