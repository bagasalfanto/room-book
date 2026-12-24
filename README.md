# RoomBook

Aplikasi web untuk mencari ruangan kampus yang kosong, mengajukan reservasi, dan memantau statusnya. Admin mengelola ruangan dan pengguna, serta menyetujui atau menolak reservasi. Jadwal yang bentrok ditolak otomatis.

Tugas mata kuliah CAK3EAB3 Komputasi Awan dan Terdistribusi, kelas IF-12-06.

**Link demo:** https://roombook-if1206.vercel.app. Profil anggota ada di [/tim](https://roombook-if1206.vercel.app/tim) dan bisa dibuka tanpa login.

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

## Konfigurasi

Nilai yang berbeda di setiap lingkungan dibaca dari environment variable, bukan ditulis di kode. Untuk lokal semuanya punya nilai bawaan, jadi langkah ini boleh dilewati.

| Variabel | Dipakai oleh | Kegunaan | Bawaan lokal | Production |
|---|---|---|---|---|
| `PORT` | Back-end | Port API | `4000` | opsional |
| `JWT_SECRET` | Back-end | Kunci untuk menandatangani token login | nilai khusus lokal | **wajib** |
| `SEED_PASSWORD` | Back-end | Kata sandi akun demo | `roombook-dev` | **wajib** |
| `COOKIE_SECURE` | Back-end | `true` jika situs dibuka lewat HTTPS | `false` | sesuai situs |
| `NODE_ENV` | Back-end | Jika `production`, back-end menolak menyala tanpa dua variabel wajib di atas | kosong | `production` |
| `API_URL` | Front-end | Alamat back-end tanpa `/` di akhir, dibaca saat build | `http://127.0.0.1:4000` | **wajib** |

Untuk mengganti nilainya di komputer sendiri, salin file contoh lalu ubah isinya:

```
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

File `.env` dan `.env.local` diabaikan Git. Hanya `.env.example`, yang tidak berisi rahasia asli, yang ikut ke repo.

## Akun demo

| Email | Role |
|---|---|
| admin@roombook.test | admin |
| dina@roombook.test | user |
| budi@roombook.test | user |

Kata sandi lokal untuk ketiganya: `roombook-dev`. Di server, kata sandinya adalah nilai `SEED_PASSWORD` (lihat bagian deploy).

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

## Deploy ke Vercel (Tugas 12)

Front-end dan back-end menjadi dua proyek Vercel dari repo yang sama. Paket Hobby (gratis) cukup.

| Proyek | Root Directory | Preset | Environment variable |
|---|---|---|---|
| Back-end | `backend` | Express | `JWT_SECRET` dan `SEED_PASSWORD` (nilai acak), `COOKIE_SECURE` = `true` |
| Front-end | `frontend` | Next.js | `API_URL` = alamat proyek back-end, tanpa `/` di akhir |

1. Di Vercel, pilih **Add New > Project**, import repo ini, lalu klik **Import single project** di baris `backend`. Isi environment variable sebelum menekan **Deploy**.
2. Buka `https://<alamat-back-end>/api/health`. Jawabannya harus berisi `"status":"ok"`.
3. Ulangi untuk `frontend` dengan `API_URL` dari langkah 1.

Setiap push ke `main` men-deploy keduanya. `API_URL` dibaca saat build, jadi kalau nilainya diganti, jalankan **Redeploy**.

Vercel bisa mematikan atau menggandakan back-end kapan saja, sehingga reservasi yang tersimpan di memori bisa kembali ke data awal.

## Deploy ke AWS EC2 (Tugas 11)

Server Tugas 11 sudah dihapus. Langkah ini untuk memasangnya lagi.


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

## Kontribusi anggota (Tugas 12)

| Nama | NIM | Kontribusi |
|---|---|---|
| Regita Hutri Cahyaningrum | 103112430115 | Desain halaman profil anggota |
| Nadira Hikmah Fatheena | 103112430075 | Jargon Vercel dan firewall |
| Shellyn Euriska Putri | 103112430114 | Perbandingan PaaS dan IaaS |
| Bagas Alfanto | 103112430025 | Deploy aplikasi ke Vercel |
