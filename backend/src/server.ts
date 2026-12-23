import { app } from "./app.ts";

const port = process.env.PORT || 4000;

const server = app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Back-end RoomBook berjalan di port ${port}`);
});

// Bawaan Node 5 detik: proxy Next.js bisa memakai koneksi yang baru saja ditutup (ECONNRESET).
// Harus lebih lama dari batas menganggur load balancer AWS, yaitu 60 detik.
server.keepAliveTimeout = 65_000;
