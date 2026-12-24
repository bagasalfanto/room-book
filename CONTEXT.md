# RoomBook

Aplikasi untuk mencari ruangan kampus yang kosong, mengajukan reservasi, dan memproses persetujuannya.

## Language

### Pelaku

**Pengguna**:
Orang yang punya akun, dengan role `user` (mahasiswa/dosen) atau `admin`.
_Avoid_: Member, customer

**Tamu**:
Pengunjung yang belum login.

**Pemilik**:
Pengguna yang membuat sebuah reservasi. Hanya Pemilik yang boleh mengubah atau membatalkannya, termasuk jika ada admin lain.
_Avoid_: Peminjam, pemesan (kecuali sebagai judul kolom)

**Anggota tim**:
Mahasiswa yang membuat RoomBook dan ditampilkan di halaman Tim. Bukan Pengguna, dan tidak otomatis punya akun.
_Avoid_: Profil (itu data akun Pengguna)

### Ruangan

**Ruangan**:
Tempat di kampus yang bisa dipesan, punya gedung, kapasitas, dan fasilitas.

**Ruangan nonaktif**:
Ruangan yang tidak menerima reservasi baru. Reservasi yang sudah ada tetap berlaku.
_Avoid_: Ruangan dihapus, ditutup

**Kosong / Terpakai**:
Keadaan sebuah Ruangan pada satu jadwal tertentu. Terpakai berarti ada Reservasi aktif yang bentrok dengan jadwal itu.
_Avoid_: Aktif/nonaktif untuk makna ini

### Reservasi

**Reservasi**:
Permintaan memakai satu Ruangan pada satu tanggal dan rentang jam, dengan status Menunggu, Disetujui, Ditolak, atau Dibatalkan.
_Avoid_: Booking, pesanan

**Reservasi aktif**:
Reservasi berstatus Menunggu atau Disetujui. Hanya ini yang bisa menyebabkan Bentrok.

**Bentrok**:
Dua Reservasi aktif di Ruangan dan tanggal yang sama dengan jam yang tumpang tindih. Jadwal yang bersebelahan bukan Bentrok.

**Lewat waktu**:
Reservasi Menunggu yang waktu mulainya sudah lewat. Hanya bisa ditolak dan statusnya tidak berubah sendiri.
_Avoid_: Expired, kedaluwarsa

**Mendatang / Riwayat**:
Mendatang adalah Reservasi aktif yang belum selesai. Selain itu semuanya Riwayat.
