import { Router } from "express";
import { checkLogin, clearLoginCookie, currentUser, requireAuth, setLoginCookie } from "../auth.ts";
import { HttpError } from "../rules.ts";
import { createUser, publicUser } from "./users.ts";

export const authRoutes = Router();

authRoutes.post("/register", (req, res) => {
  const user = createUser(req.body, "user"); // role dari body diabaikan
  setLoginCookie(res, user);
  res.status(201).json(publicUser(user));
});

authRoutes.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    throw new HttpError(400, "Email dan kata sandi wajib diisi.");
  }
  if (password.length > 128) throw new HttpError(400, "Kata sandi maksimal 128 karakter.");
  const user = checkLogin(email.trim().toLowerCase(), password);
  setLoginCookie(res, user);
  res.json(publicUser(user));
});

authRoutes.post("/logout", (_req, res) => {
  clearLoginCookie(res);
  res.status(204).end();
});

authRoutes.get("/me", requireAuth, (_req, res) => {
  res.json(publicUser(currentUser(res)));
});
