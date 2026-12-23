import { randomUUID } from "node:crypto";
import { Router } from "express";
import { currentUser, hashPassword, requireAdmin, requireAuth } from "../auth.ts";
import { reservations, users, type User } from "../data.ts";
import { HttpError, isActiveAndUnfinished, parseEmail, parsePassword, parseText } from "../rules.ts";

export const userRoutes = Router();
userRoutes.use(requireAuth);

export function publicUser({ password, ...user }: User) {
  return user;
}

// Dipakai register dan "tambah pengguna" oleh admin.
export function createUser(body: any, role: User["role"]): User {
  const name = parseText(body.name, "Nama", 1, 100);
  const email = parseEmail(body.email);
  const password = parsePassword(body.password);
  checkEmailFree(email);
  const user = { id: randomUUID(), name, email, password: hashPassword(password), role };
  users.push(user);
  return user;
}

function checkEmailFree(email: string, ownId?: string) {
  if (users.some((u) => u.email === email && u.id !== ownId)) {
    throw new HttpError(409, "Email sudah terdaftar.");
  }
}

function parseRole(value: unknown): User["role"] {
  if (value !== "user" && value !== "admin") throw new HttpError(400, "Role harus user atau admin.");
  return value;
}

function findUser(id: string): User {
  const user = users.find((u) => u.id === id);
  if (!user) throw new HttpError(404, "Pengguna tidak ditemukan.");
  return user;
}

function checkSelfOrAdmin(me: User, id: string) {
  if (me.role !== "admin" && me.id !== id) {
    throw new HttpError(403, "Anda tidak boleh membuka data pengguna lain.");
  }
}

userRoutes.get("/", requireAdmin, (req, res) => {
  const q = req.query.q ?? "";
  if (typeof q !== "string") throw new HttpError(400, "Kata pencarian tidak benar.");
  const keyword = q.trim().toLowerCase();
  const found = users.filter((u) => u.name.toLowerCase().includes(keyword) || u.email.includes(keyword));
  res.json(found.map(publicUser));
});

userRoutes.get("/:id", (req, res) => {
  checkSelfOrAdmin(currentUser(res), req.params.id);
  res.json(publicUser(findUser(req.params.id)));
});

userRoutes.post("/", requireAdmin, (req, res) => {
  res.status(201).json(publicUser(createUser(req.body, parseRole(req.body.role))));
});

userRoutes.put("/:id", (req, res) => {
  const me = currentUser(res);
  checkSelfOrAdmin(me, req.params.id);
  const user = findUser(req.params.id);

  const { body } = req;
  const role = body.role === undefined ? user.role : parseRole(body.role);
  if (role !== user.role) {
    if (me.role !== "admin") throw new HttpError(403, "Hanya admin yang boleh mengganti role.");
    if (me.id === user.id) throw new HttpError(409, "Anda tidak bisa menurunkan role akun sendiri.");
  }
  const name = parseText(body.name, "Nama", 1, 100);
  const email = parseEmail(body.email);
  checkEmailFree(email, user.id);
  // Kata sandi kosong berarti tidak diganti.
  const password =
    body.password === undefined || body.password === "" ? user.password : hashPassword(parsePassword(body.password));

  Object.assign(user, { name, email, password, role });
  res.json(publicUser(user));
});

userRoutes.delete("/:id", requireAdmin, (req, res) => {
  const user = findUser(req.params.id);
  if (user.id === currentUser(res).id) throw new HttpError(409, "Anda tidak bisa menghapus akun sendiri.");
  if (reservations.some((r) => r.user_id === user.id && isActiveAndUnfinished(r))) {
    throw new HttpError(409, "Pengguna masih punya reservasi aktif, jadi tidak bisa dihapus.");
  }
  users.splice(users.indexOf(user), 1);
  res.status(204).end();
});
