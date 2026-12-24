import { hostname } from "node:os";
import cookieParser from "cookie-parser";
import express, { type NextFunction, type Request, type Response } from "express";
import { hashPassword, SEED_PASSWORD } from "./auth.ts";
import { seed } from "./data.ts";
import { authRoutes } from "./routes/auth.ts";
import { reservationRoutes } from "./routes/reservations.ts";
import { roomRoutes } from "./routes/rooms.ts";
import { userRoutes } from "./routes/users.ts";
import { HttpError } from "./rules.ts";

seed(() => hashPassword(SEED_PASSWORD));

export const app = express();

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use((req, _res, next) => {
  req.body ??= {}; // Express 5 mengisi undefined jika tidak ada body
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", instance: hostname() });
});
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/users", userRoutes);
app.use("/api/reservations", reservationRoutes);

app.use(() => {
  throw new HttpError(404, "Alamat API tidak ditemukan.");
});

const errorCodes: Record<number, string> = {
  401: "UNAUTHENTICATED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  500: "INTERNAL",
};

// Express mengenali error handler dari jumlah parameternya, jadi _next harus ada.
app.use((error: any, _req: Request, res: Response, _next: NextFunction) => {
  let status = 500;
  let message = "Terjadi kesalahan di server.";
  if (error instanceof HttpError) {
    status = error.status;
    message = error.message;
  } else if (error.status >= 400 && error.status < 500) {
    // Error dari Express sendiri: JSON rusak, body terlalu besar, URL rusak.
    status = error.status;
    message = status === 413 ? "Ukuran data melebihi 100 KB." : "Format permintaan tidak benar.";
  } else {
    console.error(error);
  }
  res.status(status).json({ error: { code: errorCodes[status] ?? "VALIDATION", message } });
});

// Vercel memakai file ini sebagai pintu masuk dan mencari default export.
export default app;
