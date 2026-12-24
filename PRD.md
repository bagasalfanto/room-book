# PRD: RoomBook, Reservasi Ruangan Kampus

| | |
|---|---|
| Mata kuliah | CAK3EAB3 Komputasi Awan dan Terdistribusi, kelas IF-12-06 |
| Dipakai untuk | Tugas 11 (kode + AWS EC2) dan Tugas 12 (deploy front-end ke Vercel) |
| Sumber | Tugas 9 (masalah, entitas, fitur, use case) dan Tugas 10 (wireframe, arsitektur) |
| Pembaca | Claude Code dan anggota kelompok |

**Cara pakai:** simpan file ini di root repo, lalu kerjakan milestone di bagian 15 satu per satu. Jika ada yang bertentangan dengan Tugas 9/10, PRD ini yang berlaku. Perbedaannya dicatat di bagian 17.

---

## 1. Latar belakang dan tujuan

**Masalah.** Pemesanan ruang kelas, lab, dan ruang rapat masih lewat chat atau formulir. Ruangan kosong tidak terlihat, jawaban lambat, dan satu ruangan bisa dijanjikan ke dua kelompok.

**Solusi.** RoomBook adalah aplikasi web untuk mencari ruangan kosong, mengajukan reservasi, dan memantau statusnya. Admin mengelola data dan memberi persetujuan. Backend menolak jadwal yang bentrok.

**Tujuan produk**
1. Pengguna menemukan ruangan kosong berdasarkan tanggal, jam, dan kapasitas.
2. Tidak pernah ada dua reservasi aktif yang tumpang tindih di ruangan yang sama.
3. Admin memproses permintaan dari satu halaman.

**Tujuan akademik**
1. Front-end dan back-end terpisah, berkomunikasi lewat HTTP, kodenya di GitHub (Tugas 11 soal 2).
2. Bisa dipasang di satu EC2 Linux dengan satu script bash (Tugas 11 soal 3).
3. Kode yang sama bisa jalan di belakang load balancer tanpa diubah (Tugas 11 soal 5).
4. Front-end bisa dideploy ke Vercel tanpa menulis ulang kode (Tugas 12).

## 2. Ruang lingkup

**P0, wajib:** login, register, logout, cari ruangan, buat/lihat/ubah/batalkan reservasi, cek bentrok, admin ruangan (CRUD), admin pengguna (CRUD), admin persetujuan, script deploy.

**P1, kalau sempat:** halaman profil sendiri.

**Tugas 12, jangan dibuat di Tugas 11:** halaman `/tim` (bagian 16).

**Tidak dibuat:** database, notifikasi email, upload foto, kalender, reservasi berulang, lupa password, login Google, Docker, CI/CD, dark mode, multi-bahasa.

## 3. Batasan dari mata kuliah

- **Tanpa database.** Data berupa JSON/dict di memori back-end, diisi seed saat server menyala, dan kembali ke seed saat restart. Jangan menambah SQLite, Redis, atau penyimpanan ke file.
- Minimal 3 entitas dengan CRUD, dan minimal 1 fitur yang memakai 2 entitas atau lebih.
- Front-end dan back-end berkomunikasi lewat HTTP.

## 4. Keputusan teknis

| Keputusan | Pilihan | Alasan | Konsekuensi |
|---|---|---|---|
| Front-end | Next.js 16 (App Router), TypeScript, Tailwind CSS 4 | Didukung langsung oleh Vercel | Butuh proses Node di server, bukan file statis murni seperti Tugas 10 |
| Back-end | Express 5, TypeScript, proses terpisah | Sesuai Tugas 10: back-end punya VM sendiri dan bisa digandakan di belakang load balancer. Data di memori aman karena prosesnya hidup terus | Ada dua aplikasi yang dijalankan |
| Bukan Next.js API routes | Ditolak | Di Vercel, API routes berjalan sebagai function yang bisa punya banyak instance dan mati sendiri, sehingga data di memori bisa hilang atau berbeda antar-request | - |
| Runtime | Node.js 24 LTS | Bisa menjalankan `.ts` langsung, jadi back-end tidak perlu build | Import wajib berekstensi `.ts`, tanpa `enum` |
| Komunikasi | Browser selalu memanggil `/api/...` (path relatif). Next.js meneruskannya ke back-end lewat `rewrites()` | Satu mekanisme untuk lokal, EC2, dan Vercel. Tidak perlu CORS, dan halaman HTTPS Vercel tidak memanggil HTTP langsung dari browser | `API_URL` dibaca saat build. Kalau nilainya berubah, harus build ulang |
| Login | JWT di cookie `httpOnly` | Stateless: back-end mana pun bisa memverifikasi asalkan `JWT_SECRET` sama | - |
| Hash password | `node:crypto` (`scryptSync`) | Bawaan Node, tidak perlu library | - |
| Repo | Satu repo, dua folder | Mudah di-zip dan dikumpulkan | Vercel perlu Root Directory = `frontend` |

**Dependensi back-end:** `express`, `cookie-parser`, `jsonwebtoken`. Dev: `typescript`, `@types/*`.
**Dependensi front-end:** bawaan `create-next-app` ditambah shadcn/ui beserta dependensinya. Tidak perlu library state management, form, atau tanggal.

## 5. Arsitektur

### 5.1 Struktur repo

```
roombook/
├── PRD.md
├── README.md              # cara jalan lokal, link demo, akun demo, kontribusi anggota
├── .gitignore             # node_modules, .next, .env*, !.env.example, *.pem, *.zip
├── backend/
│   ├── package.json       # "type": "module"; script dev, start, test, typecheck
│   ├── tsconfig.json      # noEmit, erasableSyntaxOnly, verbatimModuleSyntax,
│   │                      # allowImportingTsExtensions, module nodenext
│   ├── .env.example
│   ├── src/
│   │   ├── server.ts      # listen
│   │   ├── app.ts         # express app + route + error handler (dipakai test)
│   │   ├── data.ts        # tipe, seed, koleksi di memori
│   │   ├── rules.ts       # cek bentrok, validasi, waktu WIB
│   │   ├── auth.ts        # hash, token, requireAuth, requireAdmin
│   │   └── routes/        # auth.ts, rooms.ts, users.ts, reservations.ts
│   └── test/api.test.ts
├── frontend/
│   ├── package.json
│   ├── next.config.ts     # rewrites /api/:path* -> API_URL
│   ├── .env.example
│   ├── app/               # halaman (bagian 9)
│   ├── components/        # komponen bersama (bagian 11.4)
│   └── lib/api.ts         # satu fungsi fetch + tipe data
└── scripts/
    ├── deploy.sh          # bagian 13
    └── cek-server.sh      # bagian 13
```

### 5.2 Tugas 11: satu EC2

```
Browser --HTTP:80--> [ EC2 Ubuntu ]
                       Nginx :80 --> Next.js :3000 --/api/*--> Express :4000 (data di memori)
```

Port 3000 dan 4000 tidak dibuka di Security Group.

### 5.3 Usulan perbaikan: Tugas 11 soal 5 (digambar, tidak dibangun)

```
                        +--> ASG Front-end (AZ-a, AZ-b)   tier presentasi
Browser --> ALB --------|
            path /api/* +--> ASG Back-end  (AZ-a, AZ-b)   tier aplikasi, data JSON di memori
```

Kode tidak berubah karena browser hanya mengenal `/api`. Syaratnya, semua back-end memakai `JWT_SECRET` yang sama.

### 5.4 Tugas 12: front-end di Vercel

```
Browser --HTTPS--> Vercel (Next.js) --rewrite /api/*--> Vercel (Express, proyek terpisah)
```

EC2 harus dihapus di akhir Tugas 11, jadi back-end pindah ke Vercel dan front-end cukup mengganti `API_URL`. Rencana awalnya Render, tetapi layanan gratisnya meminta verifikasi kartu. Konsekuensinya, data di memori bisa kembali ke data awal kapan saja karena Vercel tidak menjamin satu instance terus hidup.

### 5.5 Keterbatasan yang diterima

- Data hilang saat back-end restart.
- Kalau back-end lebih dari satu, tiap instance punya data sendiri. Reservasi di Back-end 1 tidak terlihat di Back-end 2. Sudah dijelaskan di Tugas 10 nomor 2. Solusi nyatanya adalah penyimpanan bersama, yang berada di luar aturan mata kuliah.

## 6. Role dan hak akses

| Aksi | Tamu | User (mahasiswa/dosen) | Admin |
|---|:-:|:-:|:-:|
| Register, login | ya | - | - |
| Cari ruangan, lihat detail ruangan | - | ya | ya |
| Buat reservasi | - | ya | ya |
| Lihat, ubah, batalkan reservasi **sendiri** | - | ya | ya |
| Lihat semua reservasi | - | - | ya |
| Setujui / tolak reservasi | - | - | ya |
| Tambah, ubah, hapus ruangan | - | - | ya |
| Lihat semua, tambah, ubah, hapus pengguna, ganti role | - | - | ya |
| Lihat dan ubah profil sendiri (P1) | - | ya | ya |

- Register selalu menghasilkan role `user`. Field `role` dari body register diabaikan.
- **Hak akses diperiksa di back-end.** Menyembunyikan tombol di front-end hanya soal tampilan.
- Role dibaca dari data pengguna di setiap request, bukan dari isi token, supaya perubahan role langsung berlaku.

## 7. Model data

```ts
type Room = {
  id: string; name: string; building: string; capacity: number;
  facilities: string[]; is_active: boolean;
};
type User = {
  id: string; name: string; email: string;
  password: string;              // hash scrypt + salt, tidak pernah dikirim ke client
  role: "user" | "admin";
};
type Reservation = {
  id: string; room_id: string; user_id: string;
  date: string;                  // "YYYY-MM-DD"
  start_time: string;            // "HH:mm"
  end_time: string;              // "HH:mm"
  purpose: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
};
```

- Data seed memakai id tetap (`room-1`, `user-1`), supaya sama di semua instance. Data baru memakai `crypto.randomUUID()`. **Jangan memakai angka urut:** setelah restart, id lama bisa terpakai lagi oleh orang lain dan token lama ikut berlaku.
- Tanggal dan jam selalu WIB (`Asia/Jakarta`). Server EC2 memakai UTC, jadi "sekarang" harus dihitung dengan `timeZone: "Asia/Jakarta"`. Format string di atas bisa dibandingkan langsung sebagai teks.

### Seed

| Ruangan | Gedung | Kapasitas | Fasilitas | Aktif |
|---|---|---|---|---|
| Lab Cloud 301 | A | 40 | PC, Proyektor, AC | ya |
| Lab Jaringan 302 | A | 30 | PC, Router, AC | ya |
| Kelas B-205 | B | 35 | Proyektor, AC | ya |
| Kelas C-101 | C | 50 | Proyektor, Sound system | ya |
| Ruang Rapat 1 | C | 12 | TV, Papan tulis | ya |
| Aula Mini | D | 80 | Sound system, Panggung | **tidak** |

| Pengguna | Email | Role |
|---|---|---|
| Admin RoomBook | admin@roombook.test | admin |
| Dina Mahasiswa | dina@roombook.test | user |
| Budi Dosen | budi@roombook.test | user |

Password ketiganya berasal dari env `SEED_PASSWORD`. Nama di atas fiktif; jangan memakai data asli orang.

Reservasi: 5 buah dengan tanggal **relatif terhadap hari ini**, supaya demo tidak basi. Isinya: besok (approved), lusa (pending), +7 hari (pending, milik Budi), -7 hari (approved, riwayat), dan -3 hari (rejected).

## 8. Aturan bisnis

**Bentrok.** Dua reservasi bentrok jika ruangan dan tanggalnya sama, keduanya `pending` atau `approved`, dan `start_A < end_B && end_A > start_B`. Jadwal 09:00-11:00 dan 11:00-13:00 **tidak** bentrok. Saat mengubah reservasi, abaikan dirinya sendiri.

**Atomik.** Cek bentrok dan penyimpanan harus berada di satu blok sinkron tanpa `await` di antaranya, supaya dua request bersamaan tidak sama-sama lolos.

**Validasi reservasi**
- Format tanggal dan jam benar, tanggalnya benar-benar ada, `start_time < end_time`, dan waktu mulai belum lewat.
- Ruangan ada dan aktif.
- `purpose` 3-200 karakter.

**Perubahan status**

| Dari | Aksi | Oleh | Menjadi |
|---|---|---|---|
| (baru) | buat | user/admin | `pending` |
| `pending` | setujui, selama belum lewat waktu mulai | admin | `approved` |
| `pending` | tolak | admin | `rejected` |
| `pending`, `approved` | ubah, selama belum mulai | pemilik | `pending` (perlu disetujui ulang) |
| `pending`, `approved` | batalkan, selama belum mulai | pemilik | `cancelled` |
| `rejected`, `cancelled` | tidak ada | - | tetap |

**Menghapus**
- Ruangan atau pengguna yang masih punya reservasi `pending`/`approved` yang belum selesai tidak bisa dihapus (409). Untuk ruangan, sarankan menonaktifkannya.
- Riwayat yang ruangan atau penggunanya sudah dihapus tetap tampil dengan nama "(dihapus)".
- Ruangan boleh dinonaktifkan walau masih punya reservasi aktif. Reservasi itu tetap berlaku dan masih bisa disetujui, ditolak, atau dibatalkan. Kalau diubah, pemilik harus memilih ruangan yang aktif.
- Admin tidak bisa menghapus akunnya sendiri atau menurunkan role-nya sendiri, supaya selalu ada admin.

**Akun**
- Email disimpan huruf kecil dan unik. Password minimal 8 karakter.
- Pesan login gagal selalu "Email atau kata sandi salah", tanpa memberi tahu mana yang salah.

## 9. Halaman

Nomor wireframe merujuk ke Tugas 10:
- [Halaman 1-4](docs/wireframe/tugas10-halaman-1-4.png): login, register, cari ruangan, buat reservasi
- [Halaman 5-8](docs/wireframe/tugas10-halaman-5-8.png): reservasi saya, admin ruangan, admin pengguna, admin persetujuan

Wireframe ini low-fidelity: ikuti **tata letak dan isinya**, sedangkan warna dan font mengikuti bagian 11. Jika berbeda dengan PRD, lihat bagian 17. Kalau wireframe high-fidelity Tugas 11 sudah ada di folder yang sama, pakai itu sebagai acuan utama.

| Rute | Wireframe | Akses | Isi |
|---|:-:|---|---|
| `/` | - | semua | Alihkan ke `/ruangan` jika sudah login, ke `/login` jika belum |
| `/login` | 1 | tamu | Email, kata sandi, link daftar, pesan error di form |
| `/register` | 2 | tamu | Nama, email, kata sandi, ulangi kata sandi. Berhasil = langsung login |
| `/ruangan` | 3 | login | Form cari (tanggal, mulai, selesai, kapasitas min.) dan grid kartu ruangan |
| `/reservasi/baru` | 4 | login | Form reservasi. Ruangan dan jadwal terisi dari query string hasil pencarian |
| `/reservasi/[id]/ubah` | 4 | pemilik | Form yang sama, terisi data lama |
| `/reservasi` | 5 | login | Tab Mendatang/Riwayat. Aksi Detail (dialog), Ubah, Batalkan |
| `/admin/ruangan` | 6 | admin | Tabel, tambah/ubah lewat dialog, hapus dengan konfirmasi |
| `/admin/pengguna` | 7 | admin | Tabel, pencarian nama/email, tambah/ubah lewat dialog, hapus dengan konfirmasi |
| `/admin/persetujuan` | 8 | admin | Tabel reservasi pending (termasuk kolom Keperluan), tombol Setujui dan Tolak. Yang sudah lewat waktu mulai diberi keterangan "Lewat waktu" dan hanya bisa ditolak |
| `/profil` (P1) | - | login | Ubah nama dan kata sandi |
| `/tim` (Tugas 12) | - | semua | Profil Anggota tim: foto, nama, NIM, dan kontribusi |

**Perilaku umum**
- Navbar: Ruangan, Reservasi saya, Admin (khusus admin), nama pengguna, dan Keluar.
- Tamu yang membuka halaman login-only dialihkan ke `/login`. User biasa yang membuka `/admin/*` dialihkan ke `/ruangan`. Respons 401 dari API mana pun mengarah ke `/login`.
- Setiap halaman data punya empat keadaan: memuat, kosong (dengan ajakan bertindak), error (dengan tombol coba lagi), dan berisi.
- Semua aksi hapus dan batalkan meminta konfirmasi.
- Tombol submit nonaktif selama request berjalan.

**`/ruangan`**
- Saat dibuka, form terisi besok 09:00-11:00 dan hasilnya langsung tampil.
- Kartu berisi nama, kapasitas, gedung, fasilitas, badge Kosong/Terpakai, dan tombol Pesan. Ruangan terpakai tampil paling bawah dengan tombol nonaktif "Tidak tersedia".
- Ruangan nonaktif tidak tampil. Gambar ruangan cukup blok warna dengan kode ruangan.

**Form reservasi**
- Jika API menjawab 409, tampilkan peringatan di form berisi jam yang bentrok. Isian pengguna tidak boleh hilang.

**`/reservasi`**
- Mendatang: `pending`/`approved` yang belum selesai, urut dari yang terdekat. Sisanya masuk Riwayat, urut dari yang terbaru.
- Tombol Ubah dan Batalkan hanya tampil jika diizinkan aturan di bagian 8.

## 10. API

Base path `/api`, format JSON. Error selalu berbentuk:

```json
{ "error": { "code": "CONFLICT", "message": "Ruangan sudah dipesan pukul 09:00-11:00." } }
```

| Kode | Arti |
|---|---|
| 400 `VALIDATION` | Input salah |
| 401 `UNAUTHENTICATED` | Belum login atau token tidak berlaku |
| 403 `FORBIDDEN` | Role atau kepemilikan tidak sesuai |
| 404 `NOT_FOUND` | Data tidak ada |
| 409 `CONFLICT` | Jadwal bentrok, email terpakai, atau data masih dipakai |
| 500 `INTERNAL` | Kesalahan server, tanpa membocorkan stack trace |

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/health` | publik | `{ "status": "ok", "instance": "<hostname>" }`. Dipakai health check dan untuk membuktikan round-robin |
| POST | `/auth/register` | publik | `{name, email, password}` → 201 + user, set cookie |
| POST | `/auth/login` | publik | `{email, password}` → 200 + user, set cookie |
| POST | `/auth/logout` | publik | 204, hapus cookie |
| GET | `/auth/me` | login | User yang sedang login |
| GET | `/rooms` | login | User melihat yang aktif saja, admin melihat semua |
| GET | `/rooms/available?date=&start=&end=&capacity=` | login | Ruangan aktif dengan kapasitas cukup, ditambah `available: boolean` |
| GET | `/rooms/:id` | login | |
| POST | `/rooms` | admin | 201 |
| PUT | `/rooms/:id` | admin | |
| DELETE | `/rooms/:id` | admin | 204, atau 409 jika masih dipakai |
| GET | `/users?q=` | admin | Cari di nama dan email |
| GET | `/users/:id` | admin/diri sendiri | |
| POST | `/users` | admin | `{name, email, password, role}` |
| PUT | `/users/:id` | admin/diri sendiri | Hanya admin yang boleh mengganti `role`. `password` opsional |
| DELETE | `/users/:id` | admin | 204, atau 409 |
| GET | `/reservations` | login | Milik sendiri. Admin: tambahkan `?scope=all&status=pending` |
| GET | `/reservations/:id` | pemilik/admin | |
| POST | `/reservations` | login | `{room_id, date, start_time, end_time, purpose}`. `user_id` diambil dari sesi, bukan dari body |
| PUT | `/reservations/:id` | pemilik | Field sama dengan POST, status kembali `pending` |
| DELETE | `/reservations/:id` | pemilik | Mengubah status menjadi `cancelled`, datanya tidak dihapus |
| PATCH | `/reservations/:id/status` | admin | `{status: "approved" \| "rejected"}` |

Respons reservasi menyertakan `room_name` dan `user_name`. Respons user tidak pernah menyertakan `password`.

Route `/rooms/available` didaftarkan sebelum `/rooms/:id`.

## 11. Desain (juga bahan tabel Tugas 11 soal 1)

Suasana: tenang, jelas, seperti papan informasi kampus. Nilai di bawah adalah usulan. **Kalau wireframe final memakai nilai lain, ubah bagian ini dulu sebelum menulis kode**, supaya wireframe dan aplikasi sama.

### 11.1 Warna

| Peran | Kode | Dipakai untuk |
|---|---|---|
| **Main** | `#0F5C4D` | Tombol utama, navbar aktif, link (teks putih, kontras 7,9:1) |
| **Secondary** | `#F2B705` | Aksen dan sorotan, selalu dengan teks gelap |
| Latar halaman | `#F6F8F7` | |
| Permukaan | `#FFFFFF` | Kartu, tabel, dialog |
| Teks utama | `#1B2621` | |
| Teks sekunder | `#55635D` | |
| Garis input | `#7C8A84` | |
| Bahaya | `#B42318` | Hapus, batalkan, tolak |

| Status | Teks | Latar |
|---|---|---|
| Menunggu (`pending`) | `#8A5A00` | `#FFF4D6` |
| Disetujui (`approved`), Kosong | `#14643C` | `#DFF3E6` |
| Ditolak (`rejected`) | `#A32020` | `#FCE4E4` |
| Dibatalkan (`cancelled`), Terpakai | `#4A5560` | `#E8ECEF` |

Status selalu ditulis dengan teks, tidak hanya warna.

### 11.2 Font

- **Main:** Plus Jakarta Sans (600/700), untuk judul, tombol, dan navbar.
- **Secondary:** Inter (400/500), untuk isi, form, dan tabel.
- Dimuat lewat `next/font/google`. Ukuran: judul halaman 28px, judul bagian 20px, isi 16px, keterangan 14px.

### 11.3 Alur navigasi tiap use case

| Use case | Alur |
|---|---|
| Daftar | Login → Daftar → (otomatis login) → Ruangan |
| Login | Login → Ruangan |
| Cari ruangan | Ruangan → isi filter → Cari → kartu hasil |
| Buat reservasi (+ cek bentrok) | Ruangan → Pesan → form → Kirim → Reservasi saya; jika bentrok tetap di form dengan peringatan |
| Lihat reservasi | Navbar Reservasi saya → tab → Detail |
| Ubah reservasi | Reservasi saya → Ubah → form → Simpan → Reservasi saya (status Menunggu) |
| Batalkan reservasi | Reservasi saya → Batalkan → konfirmasi → status Dibatalkan |
| Kelola ruangan | Admin → Ruangan → Tambah/Ubah (dialog) atau Hapus (konfirmasi) |
| Kelola pengguna | Admin → Pengguna → cari → Tambah/Ubah (dialog) atau Hapus (konfirmasi) |
| Setujui/tolak | Admin → Persetujuan → Setujui/Tolak → baris hilang dari daftar |

### 11.4 Komponen yang dipakai ulang

Komponen dasar memakai shadcn/ui dengan warna dan font dari bagian 11.1 dan 11.2.

Button (utama, sekunder, bahaya), Input + label + pesan error, Select, Badge status, RoomCard, Table, Dialog dan AlertDialog (konfirmasi), Navbar, Sidebar admin, SearchBar, Alert, EmptyState.

### 11.5 Responsif dan aksesibilitas

- Nyaman dari lebar 360px. Grid kartu 1/2/3 kolom. Tabel bisa digeser horizontal di dalam wadahnya sendiri.
- Semua input punya `<label>`, fokus keyboard terlihat, dan pesan error terhubung ke input dengan `aria-describedby`.
- Input tanggal dan jam memakai `<input type="date">` dan `<input type="time">` bawaan browser.
- Seluruh teks antarmuka berbahasa Indonesia.

## 12. Keamanan dan konfigurasi

| Env | Aplikasi | Lokal | EC2 | Tugas 12 |
|---|---|---|---|---|
| `PORT` | backend | 4000 | 4000 | tidak dipakai Vercel |
| `JWT_SECRET` | backend | nilai dev | acak, dibuat `deploy.sh` | acak |
| `SEED_PASSWORD` | backend | `roombook-dev` | acak, dibuat `deploy.sh` | acak |
| `COOKIE_SECURE` | backend | `false` | `false` | `true` |
| `NODE_ENV` | backend | - | `production` | `production` |
| `API_URL` | frontend, **saat build** | `http://127.0.0.1:4000` | `http://127.0.0.1:4000` | URL proyek back-end di Vercel |

- `COOKIE_SECURE` harus `false` di EC2 karena aksesnya HTTP lewat IP. Kalau `true`, browser membuang cookie dan login seolah selalu gagal. Jangan mengaitkannya dengan `NODE_ENV`.
- Jika `NODE_ENV=production` dan `JWT_SECRET` atau `SEED_PASSWORD` kosong, back-end menolak menyala dengan pesan yang jelas.
- Cookie: `httpOnly`, `SameSite=Lax`, `path=/`, berlaku 8 jam. Algoritma JWT dikunci ke `HS256`.
- Validasi semua input di back-end, termasuk tipe datanya. Batas body JSON 100 KB.
- `.env`, `.pem`, dan rahasia lain tidak boleh masuk Git.
- EC2 memakai HTTP tanpa enkripsi. Cukup untuk demo sebentar, jadi jangan memakai password asli.

## 13. Script bash (Tugas 11 soal 3)

### `scripts/deploy.sh`

Target Ubuntu 24.04 di EC2. Pemakaian: `sudo bash scripts/deploy.sh`, dijalankan dari repo yang sudah di-clone. Maksimal sekitar 100 baris, dengan komentar singkat berbahasa Indonesia per langkah supaya mudah dijelaskan ke dosen.

1. `set -euo pipefail`. Berhenti dengan pesan jelas jika bukan root.
2. Buat swap 2 GB jika belum ada, karena `next build` rawan kehabisan memori di instance kecil.
3. Pasang Nginx, Git, dan Node.js 24 (repo NodeSource). Lewati Node jika versinya sudah 24.
4. Salin aplikasi ke `/opt/roombook`, dimiliki user sistem `roombook` (tanpa login).
5. Buat `backend/.env` berisi secret acak (`openssl rand -hex`) **hanya jika belum ada**, dengan permission 600.
6. `npm ci` di kedua folder, lalu build front-end dengan `API_URL=http://127.0.0.1:4000`.
7. Pasang dua service systemd, `roombook-backend` dan `roombook-frontend`: berjalan sebagai user `roombook`, `Restart=always`, aktif saat boot.
8. Konfigurasi Nginx: port 80 diteruskan ke `127.0.0.1:3000`. Nonaktifkan situs default.
9. Tunggu `http://localhost/api/health` menjawab, maksimal 60 detik. Jika gagal, tampilkan `journalctl` dan keluar dengan kode 1.
10. Cetak ringkasan: URL dan cara melihat password demo.

Aman dijalankan ulang untuk memperbarui aplikasi. File `.sh` harus memakai akhir baris LF (atur di `.gitattributes`: `*.sh text eol=lf`), karena CRLF dari Windows membuat bash gagal.

### `scripts/cek-server.sh`

Mencetak data untuk analisis: tanggal, versi OS, jumlah CPU, load average, RAM, disk, status tiga service (nginx, backend, frontend), dan waktu respons `/api/health`. Hanya membaca, tidak mengubah apa pun.

## 14. Pengujian

Back-end memakai `node:test` dan `fetch` bawaan, tanpa framework tambahan. Minimal:

1. Bentrok: tumpang tindih sebagian, di dalam, sama persis → 409. Bersebelahan → 201. Reservasi `rejected`/`cancelled` tidak memblokir.
2. Ubah reservasi tidak bentrok dengan dirinya sendiri, dan statusnya kembali `pending`.
3. User tidak bisa membuka `/users`, mengubah reservasi orang lain, atau menyetujui reservasi (403).
4. Register dengan `role: "admin"` tetap menghasilkan `user`.
5. Tidak ada respons yang mengandung `password`.
6. Waktu lampau ditolak menurut WIB.
7. Admin tidak bisa menghapus dirinya sendiri. Ruangan yang masih dipakai tidak bisa dihapus.

Front-end cukup `npm run build` dan uji manual sesuai bagian 11.3.

## 15. Milestone dan prompt untuk Claude Code

Kerjakan berurutan dan commit setiap selesai satu milestone.

**M1. Back-end**
> Baca PRD.md. Kerjakan milestone M1 saja: buat folder `backend/` lengkap sesuai bagian 4-8, 10, 12, dan test di bagian 14. Buat juga `.gitignore` dan `.gitattributes`. Jalankan test dan typecheck sampai lolos. Jangan menyentuh front-end.

Selesai jika: `npm test` lolos, `npm run dev` jalan, dan `GET /api/health` menjawab.

**M2. Fondasi front-end dan login**
> Baca PRD.md. Kerjakan M2: buat `frontend/` dengan Next.js sesuai bagian 4, 9, dan 11. Isinya rewrites, `lib/api.ts`, komponen bersama, navbar, halaman login dan register, serta pengalihan berdasarkan role. Ikuti gambar wireframe di `docs/wireframe/`. Jalankan bersama back-end dan buktikan login berhasil di browser.

Selesai jika: bisa daftar, login, logout, dan refresh tidak membuat pengguna keluar.

**M3. Alur pengguna**
> Baca PRD.md. Kerjakan M3: halaman `/ruangan`, `/reservasi/baru`, `/reservasi/[id]/ubah`, dan `/reservasi` sesuai bagian 8, 9, dan 11. Ikuti gambar wireframe di `docs/wireframe/`. Uji di browser termasuk kasus jadwal bentrok.

Selesai jika: cari → pesan → ubah → batalkan jalan, dan peringatan bentrok muncul tanpa menghapus isian.

**M4. Halaman admin**
> Baca PRD.md. Kerjakan M4: tiga halaman `/admin/*` sesuai bagian 6, 8, 9, dan 11. Ikuti gambar wireframe di `docs/wireframe/`. Uji sebagai admin dan pastikan user biasa ditolak, baik di halaman maupun di API.

Selesai jika: CRUD ruangan dan pengguna jalan, dan hasil persetujuan terlihat di akun user.

**M5. Script deploy dan README**
> Baca PRD.md. Kerjakan M5: `scripts/deploy.sh` dan `scripts/cek-server.sh` sesuai bagian 13, serta README. Uji `deploy.sh` sejauh mungkin di lingkungan Ubuntu 24.04 lokal, dan sebutkan dengan jujur bagian yang belum teruji.

Selesai jika: aplikasi terbuka di `http://<IP-EC2>`.

**M6 (opsional).** Halaman `/profil`.

Tugas 11 menyatakan fitur boleh dicicil sampai minggu 13. Kalau waktunya mepet, urutan prioritasnya M1, M2, M3, M5, lalu M4.

## 16. Serah terima ke Tugas 12

Untuk anggota yang mengerjakan Tugas 12:

1. **Back-end ke Vercel** (EC2 sudah dihapus). Buat proyek dari repo ini: Root Directory `backend`, preset Express, dan env sesuai bagian 12. Cek `https://<nama>.vercel.app/api/health`.
2. **Buat halaman `/tim`**, publik tanpa login, dengan link di navbar dan di halaman login. Isinya foto, nama, NIM, dan kontribusi keempat anggota. Data ditulis langsung di file halaman, foto di `frontend/public/tim/`. Pakai komponen dan warna dari bagian 11.
   > Baca PRD.md bagian 9, 11, dan 16. Buat halaman `/tim` berisi profil anggota kelompok. Jangan mengubah halaman lain selain menambah link navigasi.
3. **Front-end ke Vercel.** Import repo, **Root Directory = `frontend`**, isi env `API_URL` dengan URL back-end tanpa `/` di akhir, lalu deploy. Mengganti `API_URL` harus diikuti Redeploy.
4. **Uji** login, cari ruangan, buat reservasi, dan `/tim` dari jendela incognito.
5. **Bukti:** screenshot tab Deployments, domain, dan halaman yang terbuka. Lampirkan kode dalam `.zip`.

Yang perlu diketahui:
- Vercel bisa mematikan atau menggandakan back-end kapan saja, sehingga data kembali ke seed. Buat data contoh sesaat sebelum demo.
- Repo dimiliki satu akun GitHub. Anggota lain bisa fork repo ini, lalu import hasil fork-nya ke Vercel.
- Halaman `/tim` tetap tampil walaupun back-end mati, jadi bagian wajib Tugas 12 tidak bergantung pada back-end.

## 17. Perbedaan dari Tugas 9 dan 10

| Hal | Tugas 9/10 | PRD ini | Alasan |
|---|---|---|---|
| Server front-end | Nginx menyajikan file statis | Nginx di depan proses Next.js | Konsekuensi memakai Next.js |
| Jumlah VM saat praktik | 1 front-end + 2 back-end + ALB | 1 EC2 | Soal 3 meminta satu EC2. Rancangan penuh menjadi jawaban soal 5 |
| Hasil pencarian | Tugas 9: hanya yang kosong | Yang terpakai tetap tampil, tombol nonaktif | Mengikuti wireframe Tugas 10 |
| Tombol tambah pengguna | Tidak ada di wireframe 7 | Ada | Tugas 10 menjanjikan CRUD |
| Tombol Ubah/Batalkan pada `rejected` | Tampil di wireframe 5 | Disembunyikan | Tidak ada aksi yang sah |
| Kolom Keperluan di persetujuan | Tidak ada di wireframe 8 | Ada | Admin perlu tahu keperluan sebelum memutuskan |
| DELETE reservasi | "Delete" | Status menjadi `cancelled` | Riwayat tetap ada |

Asumsi yang boleh diubah kelompok: reservasi yang diubah harus disetujui ulang, tidak ada batas jam operasional, dan tidak ada batas jumlah reservasi per orang.
