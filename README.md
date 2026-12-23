# RoomBook

Aplikasi web untuk mencari ruangan kampus yang kosong, mengajukan reservasi, dan memantau statusnya. Admin mengelola ruangan dan pengguna, serta menyetujui atau menolak reservasi. Jadwal yang bentrok ditolak otomatis.

Tugas mata kuliah CAK3EAB3 Komputasi Awan dan Terdistribusi, kelas IF-12-06.

**Link demo:** _(diisi setelah deploy)_

## Menjalankan di komputer sendiri

Butuh [Node.js 24](https://nodejs.org). Buka dua terminal di folder repo ini. Perintahnya sama untuk PowerShell dan bash.

Terminal 1, back-end di port 4000:

```
cd backend
npm ci
npm run dev
```

Terminal 2, front-end:

```
cd frontend
npm ci
npm run dev
```

Buka http://localhost:3000. Kalau port 3000 sudah terpakai, jalankan `npm run dev -- -p 3100`, lalu buka http://localhost:3100.

Data hanya disimpan di memori back-end, jadi kembali ke data awal setiap kali back-end dinyalakan ulang.

## Akun demo

| Email | Role |
|---|---|
| admin@roombook.test | admin |
| dina@roombook.test | user |
| budi@roombook.test | user |

Kata sandi lokal untuk ketiganya: `roombook-dev`. Di server, kata sandinya acak (lihat bagian deploy).

## Menjalankan test

```
cd backend
npm test
npm run typecheck
```

Front-end diperiksa dengan `npm run build` di folder `frontend`.

## Struktur

```
backend/    API Express + TypeScript, data di memori
frontend/   Next.js + Tailwind CSS, meneruskan /api/* ke back-end
scripts/    deploy.sh (pasang di server) dan cek-server.sh (cek kondisi server)
docs/       wireframe
PRD.md      kebutuhan dan keputusan teknis
```

## Deploy ke AWS EC2

1. Buat instance **Ubuntu 24.04**. Di Security Group, buka port 22 (hanya dari IP sendiri) dan port 80. Port 3000 dan 4000 tidak perlu dibuka.
2. Masuk lewat SSH, lalu jalankan:

   ```bash
   git clone https://github.com/bagasalfanto/room-book.git roombook
   cd roombook
   sudo bash scripts/deploy.sh
   ```

3. Buka `http://<IP-EC2>`. Pakai `http`, bukan `https`.
4. Lihat kata sandi akun demo di server:

   ```bash
   sudo grep SEED_PASSWORD /opt/roombook/backend/.env
   ```

Untuk memperbarui aplikasi, jalankan `git pull` lalu `sudo bash scripts/deploy.sh` lagi. Kata sandi tidak berubah, tetapi data kembali ke data awal.

Untuk melihat kondisi server (CPU, RAM, disk, status service, waktu respons), jalankan `bash scripts/cek-server.sh`.

Situs di EC2 memakai HTTP tanpa enkripsi, jadi jangan memakai kata sandi asli.

## Kontribusi anggota

| Nama | NIM | Kontribusi |
|---|---|---|
| _(isi)_ | _(isi)_ | _(isi)_ |
| _(isi)_ | _(isi)_ | _(isi)_ |
| _(isi)_ | _(isi)_ | _(isi)_ |
| _(isi)_ | _(isi)_ | _(isi)_ |
