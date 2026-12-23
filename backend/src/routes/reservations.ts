import { randomUUID } from "node:crypto";
import { Router } from "express";
import { currentUser, requireAdmin, requireAuth } from "../auth.ts";
import { reservations, rooms, users, type Reservation, type User } from "../data.ts";
import { findConflict, hasStarted, HttpError, isActive, parseSchedule, parseText } from "../rules.ts";

export const reservationRoutes = Router();
reservationRoutes.use(requireAuth);

// Ruangan atau pengguna bisa sudah dihapus, tetapi riwayatnya tetap tampil.
function withNames(r: Reservation) {
  return {
    ...r,
    room_name: rooms.find((room) => room.id === r.room_id)?.name ?? "(dihapus)",
    user_name: users.find((user) => user.id === r.user_id)?.name ?? "(dihapus)",
  };
}

function findReservation(id: string): Reservation {
  const reservation = reservations.find((r) => r.id === id);
  if (!reservation) throw new HttpError(404, "Reservasi tidak ditemukan.");
  return reservation;
}

// Mengubah dan membatalkan punya syarat yang sama: milik sendiri, masih aktif, belum mulai.
function findChangeable(id: string, me: User): Reservation {
  const reservation = findReservation(id);
  if (reservation.user_id !== me.id) throw new HttpError(403, "Reservasi ini bukan milik Anda.");
  if (!isActive(reservation)) {
    throw new HttpError(409, "Reservasi yang sudah ditolak atau dibatalkan tidak bisa diubah lagi.");
  }
  if (hasStarted(reservation)) {
    throw new HttpError(409, "Reservasi yang sudah mulai tidak bisa diubah atau dibatalkan.");
  }
  return reservation;
}

// Validasi isi form sekaligus cek bentrok. Jangan menambah await di sini atau di
// pemanggilnya: cek dan simpan harus satu blok sinkron, supaya dua request
// bersamaan tidak sama-sama lolos.
function parseReservation(body: any, ignoreId?: string) {
  const schedule = parseSchedule(body.date, body.start_time, body.end_time);
  const purpose = parseText(body.purpose, "Keperluan", 3, 200);
  const room = rooms.find((r) => r.id === body.room_id);
  if (!room?.is_active) throw new HttpError(400, "Ruangan tidak ada atau sedang nonaktif.");

  const conflict = findConflict(reservations, room.id, schedule, ignoreId);
  if (conflict) {
    throw new HttpError(409, `Ruangan sudah dipesan pukul ${conflict.start_time}-${conflict.end_time}.`);
  }
  return { room_id: room.id, ...schedule, purpose, status: "pending" as const };
}

reservationRoutes.get("/", (req, res) => {
  const me = currentUser(res);
  const { scope, status } = req.query;
  if (scope !== undefined && scope !== "all") throw new HttpError(400, "Scope hanya boleh all.");
  if (scope === "all" && me.role !== "admin") {
    throw new HttpError(403, "Hanya admin yang boleh melihat semua reservasi.");
  }
  if (status !== undefined && !["pending", "approved", "rejected", "cancelled"].includes(status as string)) {
    throw new HttpError(400, "Status harus pending, approved, rejected, atau cancelled.");
  }
  const found = reservations.filter(
    (r) => (scope === "all" || r.user_id === me.id) && (status === undefined || r.status === status),
  );
  res.json(found.map(withNames));
});

reservationRoutes.get("/:id", (req, res) => {
  const me = currentUser(res);
  const reservation = findReservation(req.params.id);
  if (reservation.user_id !== me.id && me.role !== "admin") {
    throw new HttpError(403, "Reservasi ini bukan milik Anda.");
  }
  res.json(withNames(reservation));
});

reservationRoutes.post("/", (req, res) => {
  const reservation = { id: randomUUID(), user_id: currentUser(res).id, ...parseReservation(req.body) };
  reservations.push(reservation);
  res.status(201).json(withNames(reservation));
});

reservationRoutes.put("/:id", (req, res) => {
  const reservation = findChangeable(req.params.id, currentUser(res));
  Object.assign(reservation, parseReservation(req.body, reservation.id));
  res.json(withNames(reservation));
});

reservationRoutes.delete("/:id", (req, res) => {
  const reservation = findChangeable(req.params.id, currentUser(res));
  reservation.status = "cancelled";
  res.json(withNames(reservation));
});

reservationRoutes.patch("/:id/status", requireAdmin, (req, res) => {
  const reservation = findReservation(req.params.id);
  const { status } = req.body;
  if (status !== "approved" && status !== "rejected") {
    throw new HttpError(400, "Status harus approved atau rejected.");
  }
  if (reservation.status !== "pending") {
    throw new HttpError(409, "Hanya reservasi yang masih menunggu yang bisa disetujui atau ditolak.");
  }
  if (status === "approved" && hasStarted(reservation)) {
    throw new HttpError(409, "Waktu mulai sudah lewat, reservasi hanya bisa ditolak.");
  }
  reservation.status = status;
  res.json(withNames(reservation));
});
