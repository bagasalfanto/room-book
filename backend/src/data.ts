import { addDays, nowWib } from "./rules.ts";

export type Room = {
  id: string;
  name: string;
  building: string;
  capacity: number;
  facilities: string[];
  is_active: boolean;
};

export type User = {
  id: string;
  name: string;
  email: string;
  password: string; // hash scrypt + salt, tidak pernah dikirim ke client
  role: "user" | "admin";
};

export type Reservation = {
  id: string;
  room_id: string;
  user_id: string;
  date: string; // "YYYY-MM-DD"
  start_time: string; // "HH:mm"
  end_time: string; // "HH:mm"
  purpose: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
};

export const rooms: Room[] = [];
export const users: User[] = [];
export const reservations: Reservation[] = [];

// Id seed tetap, supaya sama di semua instance back-end.
export function seed(makePasswordHash: () => string) {
  rooms.push(
    { id: "room-1", name: "Lab Cloud 301", building: "A", capacity: 40, facilities: ["PC", "Proyektor", "AC"], is_active: true },
    { id: "room-2", name: "Lab Jaringan 302", building: "A", capacity: 30, facilities: ["PC", "Router", "AC"], is_active: true },
    { id: "room-3", name: "Kelas B-205", building: "B", capacity: 35, facilities: ["Proyektor", "AC"], is_active: true },
    { id: "room-4", name: "Kelas C-101", building: "C", capacity: 50, facilities: ["Proyektor", "Sound system"], is_active: true },
    { id: "room-5", name: "Ruang Rapat 1", building: "C", capacity: 12, facilities: ["TV", "Papan tulis"], is_active: true },
    { id: "room-6", name: "Aula Mini", building: "D", capacity: 80, facilities: ["Sound system", "Panggung"], is_active: false },
  );

  users.push(
    { id: "user-1", name: "Admin RoomBook", email: "admin@roombook.test", password: makePasswordHash(), role: "admin" },
    { id: "user-2", name: "Dina Mahasiswa", email: "dina@roombook.test", password: makePasswordHash(), role: "user" },
    { id: "user-3", name: "Budi Dosen", email: "budi@roombook.test", password: makePasswordHash(), role: "user" },
  );

  const today = nowWib().slice(0, 10);
  reservations.push(
    { id: "reservation-1", room_id: "room-1", user_id: "user-2", date: addDays(today, 1), start_time: "09:00", end_time: "11:00", purpose: "Praktikum komputasi awan", status: "approved" },
    { id: "reservation-2", room_id: "room-3", user_id: "user-2", date: addDays(today, 2), start_time: "13:00", end_time: "15:00", purpose: "Diskusi tugas kelompok", status: "pending" },
    { id: "reservation-3", room_id: "room-5", user_id: "user-3", date: addDays(today, 7), start_time: "10:00", end_time: "12:00", purpose: "Rapat koordinasi dosen", status: "pending" },
    { id: "reservation-4", room_id: "room-2", user_id: "user-2", date: addDays(today, -7), start_time: "08:00", end_time: "10:00", purpose: "Latihan konfigurasi jaringan", status: "approved" },
    { id: "reservation-5", room_id: "room-4", user_id: "user-2", date: addDays(today, -3), start_time: "15:00", end_time: "17:00", purpose: "Latihan presentasi", status: "rejected" },
  );
}
