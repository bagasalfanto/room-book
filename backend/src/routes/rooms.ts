import { randomUUID } from "node:crypto";
import { Router } from "express";
import { currentUser, requireAdmin, requireAuth } from "../auth.ts";
import { reservations, rooms, type Room } from "../data.ts";
import { findConflict, HttpError, isActiveAndUnfinished, parseSchedule, parseText } from "../rules.ts";

export const roomRoutes = Router();
roomRoutes.use(requireAuth);

function findRoom(id: string): Room {
  const room = rooms.find((r) => r.id === id);
  if (!room) throw new HttpError(404, "Ruangan tidak ditemukan.");
  return room;
}

// is_active boleh tidak dikirim: ruangan baru aktif, ruangan lama tidak berubah.
function parseRoom(body: any, defaultActive: boolean): Omit<Room, "id"> {
  const { capacity, facilities, is_active = defaultActive } = body;
  const name = parseText(body.name, "Nama ruangan", 1, 100);
  const building = parseText(body.building, "Gedung", 1, 50);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000) {
    throw new HttpError(400, "Kapasitas harus bilangan bulat 1-10000.");
  }
  if (!Array.isArray(facilities) || facilities.length > 20) {
    throw new HttpError(400, "Fasilitas harus berupa daftar, maksimal 20.");
  }
  if (typeof is_active !== "boolean") throw new HttpError(400, "Status aktif harus true atau false.");
  return {
    name,
    building,
    capacity,
    facilities: facilities.map((item) => parseText(item, "Fasilitas", 1, 50)),
    is_active,
  };
}

roomRoutes.get("/", (_req, res) => {
  const isAdmin = currentUser(res).role === "admin";
  res.json(rooms.filter((room) => isAdmin || room.is_active));
});

// Harus sebelum "/:id", supaya "available" tidak dianggap sebagai id.
roomRoutes.get("/available", (req, res) => {
  const { date, start, end, capacity = "" } = req.query;
  const schedule = parseSchedule(date, start, end);
  if (typeof capacity !== "string" || !/^\d{0,5}$/.test(capacity)) {
    throw new HttpError(400, "Kapasitas harus berupa angka.");
  }
  const result = rooms
    .filter((room) => room.is_active && room.capacity >= Number(capacity))
    .map((room) => ({ ...room, available: !findConflict(reservations, room.id, schedule) }))
    .sort((a, b) => Number(b.available) - Number(a.available));
  res.json(result);
});

roomRoutes.get("/:id", (req, res) => {
  const room = findRoom(req.params.id);
  if (!room.is_active && currentUser(res).role !== "admin") {
    throw new HttpError(404, "Ruangan tidak ditemukan.");
  }
  res.json(room);
});

roomRoutes.post("/", requireAdmin, (req, res) => {
  const room = { id: randomUUID(), ...parseRoom(req.body, true) };
  rooms.push(room);
  res.status(201).json(room);
});

roomRoutes.put("/:id", requireAdmin, (req, res) => {
  const room = findRoom(req.params.id);
  Object.assign(room, parseRoom(req.body, room.is_active));
  res.json(room);
});

roomRoutes.delete("/:id", requireAdmin, (req, res) => {
  const room = findRoom(req.params.id);
  if (reservations.some((r) => r.room_id === room.id && isActiveAndUnfinished(r))) {
    throw new HttpError(409, "Ruangan masih punya reservasi aktif. Nonaktifkan saja ruangannya.");
  }
  rooms.splice(rooms.indexOf(room), 1);
  res.status(204).end();
});
