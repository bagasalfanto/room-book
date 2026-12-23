import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { CookieOptions, NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { users, type User } from "./data.ts";
import { HttpError } from "./rules.ts";

// Nilai bawaan hanya untuk lokal. Di production, rahasia wajib diisi.
function readSecret(name: string, devValue: string): string {
  const value = process.env[name];
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    console.error(`Back-end tidak dijalankan: env ${name} wajib diisi saat NODE_ENV=production.`);
    process.exit(1);
  }
  return devValue;
}

const JWT_SECRET = readSecret("JWT_SECRET", "rahasia-dev-jangan-dipakai-di-server");
export const SEED_PASSWORD = readSecret("SEED_PASSWORD", "roombook-dev");

// ---------- Kata sandi ----------

// Salt acak membuat kata sandi yang sama menghasilkan hash yang berbeda.
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, "hex"));
}

const DUMMY_HASH = hashPassword(randomBytes(16).toString("hex"));

export function checkLogin(email: string, password: string): User {
  const user = users.find((u) => u.email === email);
  // Hash tetap dihitung walau email tidak ada, supaya lama respons
  // tidak membocorkan email mana yang terdaftar.
  const matches = verifyPassword(password, user?.password ?? DUMMY_HASH);
  if (!user || !matches) throw new HttpError(401, "Email atau kata sandi salah");
  return user;
}

// ---------- Token di cookie ----------

const COOKIE_NAME = "token";
const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  // Tidak mengikuti NODE_ENV: EC2 berstatus production tetapi masih HTTP.
  secure: process.env.COOKIE_SECURE === "true",
};

export function setLoginCookie(res: Response, user: User) {
  const token = jwt.sign({}, JWT_SECRET, { subject: user.id, algorithm: "HS256", expiresIn: "8h" });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: 8 * 60 * 60 * 1000 });
}

export function clearLoginCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

// ---------- Penjaga route ----------

// Token hanya berisi id. Role dibaca dari data setiap request,
// supaya perubahan role atau penghapusan akun langsung berlaku.
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  let userId: unknown;
  try {
    userId = jwt.verify(req.cookies[COOKIE_NAME], JWT_SECRET, { algorithms: ["HS256"] }).sub;
  } catch {
    // Token kosong, rusak, atau kedaluwarsa: userId tetap kosong.
  }
  const user = users.find((u) => u.id === userId);
  if (!user) throw new HttpError(401, "Silakan login terlebih dahulu.");
  res.locals.user = user;
  next();
}

export function currentUser(res: Response): User {
  return res.locals.user;
}

// Dipasang setelah requireAuth.
export function requireAdmin(_req: unknown, res: Response, next: NextFunction) {
  if (currentUser(res).role !== "admin") throw new HttpError(403, "Hanya admin yang boleh melakukan ini.");
  next();
}
