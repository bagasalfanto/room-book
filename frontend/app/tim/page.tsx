import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Tim RoomBook",
  description: "Profil anggota tim RoomBook, kelas IF-12-06",
};

const members = [
  {
    name: "Bagas Alfanto",
    nim: "103112430025",
    photo: "/tim/bagas.jpg",
    contribution: "Soal 1 dan 2: deploy aplikasi ke Vercel",
  },
  {
    name: "Regita Hutri Cahyaningrum",
    nim: "103112430115",
    photo: "/tim/regita.jpg",
    contribution: "Soal 2: desain halaman profil anggota",
  },
  {
    name: "Nadira Hikmah Fatheena",
    nim: "103112430075",
    photo: "/tim/nadira.jpg",
    contribution: "Soal 3 dan 4: jargon Vercel dan firewall",
  },
  {
    name: "Shellyn Euriska Putri",
    nim: "103112430114",
    photo: "/tim/shellyn.jpg",
    contribution: "Soal 5: perbandingan PaaS dan IaaS",
  },
];

// Publik, jadi di luar grup (app) yang mewajibkan login.
export default function TeamPage() {
  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="font-heading text-xl font-bold text-primary">
            RoomBook
          </Link>
          <Button asChild>
            <Link href="/login">Login</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <PageHeader title="Tim RoomBook" />
        <p className="mb-8 text-muted-foreground">
          Mahasiswa S1 Informatika kelas IF-12-06, Universitas Telkom Purwokerto.
        </p>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {members.map((member) => (
            <li key={member.nim}>
              <Card className="h-full">
                <Image
                  src={member.photo}
                  alt={`Foto ${member.name}`}
                  width={600}
                  height={600}
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="aspect-square w-full border-b-4 border-secondary object-cover"
                />
                <CardContent>
                  <CardTitle>
                    <h2>{member.name}</h2>
                  </CardTitle>
                  <CardDescription className="mt-1">NIM {member.nim}</CardDescription>
                  <h3 className="mt-4 text-sm text-primary">Kontribusi</h3>
                  <p className="mt-1">{member.contribution}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
