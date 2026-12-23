import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import type { AddressInfo } from "node:net";
import { after, afterEach, before, mock, test } from "node:test";
import jwt from "jsonwebtoken";
import { app } from "../src/app.ts";
import { SEED_PASSWORD } from "../src/auth.ts";
import { addDays, nowWib } from "../src/rules.ts";

const server = app.listen(0);
let baseUrl = "";
let admin = "";
let dina = "";
let budi = "";

before(async () => {
  if (!server.listening) await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  admin = await login("admin@roombook.test");
  dina = await login("dina@roombook.test");
  budi = await login("budi@roombook.test");
});
after(() => {
  server.close();
  server.closeAllConnections();
});
afterEach(() => mock.timers.reset());

// Semua request lewat sini, jadi pengujian nomor 5 (tidak ada respons yang
// mengandung password) berlaku untuk setiap respons di file ini.
async function api(cookie: string, method: string, path: string, body?: unknown) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: { cookie, "content-type": "application/json" },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  const text = await res.text();
  assert.doesNotMatch(text, /password/i);
  return { status: res.status, body: text ? JSON.parse(text) : null, setCookie: res.headers.get("set-cookie") ?? "" };
}

async function login(email: string, password = SEED_PASSWORD) {
  const res = await api("", "POST", "/auth/login", { email, password });
  assert.equal(res.status, 200);
  return res.setCookie.split(";")[0];
}

function assertError(res: { status: number; body: any }, status: number, code: string) {
  assert.equal(res.status, status, JSON.stringify(res.body));
  assert.deepEqual(Object.keys(res.body), ["error"]);
  assert.equal(res.body.error.code, code);
  assert.equal(typeof res.body.error.message, "string");
}

// Tanggal berjarak beberapa hari, supaya tes tidak bergantung pada jam dijalankan.
const today = nowWib().slice(0, 10);
const day = (n: number) => addDays(today, n);
const booking = (room_id: string, start_time = "09:00", end_time = "11:00", date = day(20)) => ({
  room_id, date, start_time, end_time, purpose: "Belajar kelompok",
});

// Setiap tes memakai ruangan baru, supaya tidak saling bentrok.
async function newRoom(extra = {}): Promise<string> {
  const res = await api(admin, "POST", "/rooms", { name: "Ruang Tes", building: "T", capacity: 10, facilities: ["AC"], ...extra });
  assert.equal(res.status, 201);
  return res.body.id;
}

async function book(cookie: string, body: object): Promise<string> {
  const res = await api(cookie, "POST", "/reservations", body);
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.id;
}

test("health, 404, JSON rusak, dan body terlalu besar memakai bentuk standar", async () => {
  const health = await api("", "GET", "/health");
  assert.equal(health.body.status, "ok");
  assert.equal(typeof health.body.instance, "string");
  assertError(await api("", "GET", "/tidak-ada"), 404, "NOT_FOUND");
  assertError(await api("", "POST", "/auth/login", "{rusak"), 400, "VALIDATION");
  assertError(await api("", "POST", "/auth/login"), 400, "VALIDATION");
  assertError(await api("", "POST", "/auth/login", { email: "x".repeat(110_000) }), 413, "VALIDATION");
});

test("seed: lima reservasi, tanpa bentrok, tanggal relatif terhadap hari ini", async () => {
  const { body } = await api(admin, "GET", "/reservations?scope=all");
  const seeded = body.filter((r: any) => r.id.startsWith("reservation-"));
  assert.deepEqual(
    seeded.map((r: any) => [r.date, r.status, r.user_name]),
    [
      [day(1), "approved", "Dina Mahasiswa"],
      [day(2), "pending", "Dina Mahasiswa"],
      [day(7), "pending", "Budi Dosen"],
      [day(-7), "approved", "Dina Mahasiswa"],
      [day(-3), "rejected", "Dina Mahasiswa"],
    ],
  );
  assert.equal(new Set(seeded.map((r: any) => r.room_id + r.date)).size, 5);
});

test("1. jadwal bentrok ditolak, jadwal bersebelahan diterima", async () => {
  const room = await newRoom();
  await book(dina, booking(room));
  for (const [start, end] of [["10:00", "12:00"], ["08:00", "10:00"], ["09:30", "10:30"], ["08:00", "12:00"], ["09:00", "11:00"]]) {
    const res = await api(budi, "POST", "/reservations", booking(room, start, end));
    assertError(res, 409, "CONFLICT");
    assert.equal(res.body.error.message, "Ruangan sudah dipesan pukul 09:00-11:00.");
  }
  await book(budi, booking(room, "11:00", "13:00"));
  await book(budi, booking(room, "07:00", "09:00"));
  await book(budi, booking(room, "09:00", "11:00", day(21)));
});

test("1. reservasi rejected dan cancelled tidak memblokir", async () => {
  const room = await newRoom();
  const first = await book(dina, booking(room));
  assert.equal((await api(admin, "PATCH", `/reservations/${first}/status`, { status: "rejected" })).body.status, "rejected");
  const second = await book(dina, booking(room));
  assert.equal((await api(dina, "DELETE", `/reservations/${second}`)).body.status, "cancelled");
  const third = await book(budi, booking(room));
  await api(admin, "PATCH", `/reservations/${third}/status`, { status: "approved" });
  assertError(await api(dina, "POST", "/reservations", booking(room)), 409, "CONFLICT");
});

test("dari dua request bersamaan hanya satu yang lolos", async () => {
  const room = await newRoom();
  const results = await Promise.all([dina, budi, admin].map((c) => api(c, "POST", "/reservations", booking(room))));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
});

test("2. ubah reservasi tidak bentrok dengan dirinya sendiri dan kembali pending", async () => {
  const room = await newRoom();
  const id = await book(dina, booking(room));
  await book(budi, booking(room, "12:00", "13:00"));
  await api(admin, "PATCH", `/reservations/${id}/status`, { status: "approved" });

  const changed = await api(dina, "PUT", `/reservations/${id}`, booking(room, "10:00", "12:00"));
  assert.equal(changed.status, 200);
  assert.equal(changed.body.status, "pending");
  assert.equal(changed.body.start_time, "10:00");
  assert.equal(changed.body.room_name, "Ruang Tes");

  // Perubahan yang gagal tidak boleh mengubah data.
  assertError(await api(dina, "PUT", `/reservations/${id}`, booking(room, "10:00", "12:30")), 409, "CONFLICT");
  assert.equal((await api(dina, "GET", `/reservations/${id}`)).body.end_time, "12:00");
});

test("3. hak akses user biasa dan tamu", async () => {
  const id = await book(budi, booking(await newRoom()));
  const forbidden: [string, string, unknown?][] = [
    ["GET", "/users"],
    ["GET", "/users/user-1"],
    ["POST", "/users", { name: "A", email: "a@a.test", password: "12345678", role: "user" }],
    ["PUT", "/users/user-1", { name: "A", email: "a@a.test" }],
    ["DELETE", "/users/user-3"],
    ["POST", "/rooms", {}],
    ["PUT", "/rooms/room-1", {}],
    ["DELETE", "/rooms/room-1"],
    ["GET", "/reservations?scope=all"],
    ["GET", `/reservations/${id}`],
    ["PUT", `/reservations/${id}`, booking("room-1")],
    ["DELETE", `/reservations/${id}`],
    ["PATCH", `/reservations/${id}/status`, { status: "approved" }],
  ];
  for (const [method, path, body] of forbidden) assertError(await api(dina, method, path, body), 403, "FORBIDDEN");
  for (const path of ["/auth/me", "/rooms", "/users", "/reservations"]) {
    assertError(await api("", "GET", path), 401, "UNAUTHENTICATED");
  }
  // Admin boleh melihat, tetapi hanya pemilik yang boleh mengubah dan membatalkan.
  assert.equal((await api(admin, "GET", `/reservations/${id}`)).status, 200);
  assertError(await api(admin, "PUT", `/reservations/${id}`, booking("room-1")), 403, "FORBIDDEN");
  assertError(await api(admin, "DELETE", `/reservations/${id}`), 403, "FORBIDDEN");
});

test("4. register selalu menghasilkan role user dan langsung login", async () => {
  const account = { name: "Tamu", email: " Baru@Kampus.TEST ", password: "rahasia-123", role: "admin" };
  const res = await api("", "POST", "/auth/register", account);
  assert.equal(res.status, 201);
  assert.deepEqual(res.body, { id: res.body.id, name: "Tamu", email: "baru@kampus.test", role: "user" });
  for (const attribute of [/HttpOnly/, /SameSite=Lax/, /Path=\//, /Max-Age=28800/]) assert.match(res.setCookie, attribute);
  assert.doesNotMatch(res.setCookie, /Secure/);
  assert.deepEqual((await api(res.setCookie.split(";")[0], "GET", "/auth/me")).body, res.body);

  assertError(await api("", "POST", "/auth/register", { ...account, email: "BARU@kampus.test" }), 409, "CONFLICT");
  for (const wrong of [{ name: 1 }, { email: "bukan-email" }, { email: ["a@b.test"] }, { password: "1234567" }, { password: "x".repeat(129) }]) {
    assertError(await api("", "POST", "/auth/register", { ...account, email: "lain@kampus.test", ...wrong }), 400, "VALIDATION");
  }
});

test("login gagal memakai pesan yang sama, logout menghapus cookie", async () => {
  const wrongPassword = await api("", "POST", "/auth/login", { email: "dina@roombook.test", password: "salah-sekali" });
  const unknownEmail = await api("", "POST", "/auth/login", { email: "tidak@ada.test", password: "salah-sekali" });
  assertError(wrongPassword, 401, "UNAUTHENTICATED");
  assert.equal(wrongPassword.body.error.message, "Email atau kata sandi salah");
  assert.deepEqual(unknownEmail.body, wrongPassword.body);
  assertError(await api("", "POST", "/auth/login", { email: {}, password: 1 }), 400, "VALIDATION");

  const logout = await api(dina, "POST", "/auth/logout");
  assert.equal(logout.status, 204);
  assert.match(logout.setCookie, /^token=;.*1970/);
});

test("token palsu, alg none, dan token kedaluwarsa ditolak", async () => {
  const none = jwt.sign({}, "", { subject: "user-1", algorithm: "none" });
  const forged = jwt.sign({}, "bukan-rahasia", { subject: "user-1" });
  for (const token of ["rusak", none, forged]) {
    assertError(await api(`token=${token}`, "GET", "/auth/me"), 401, "UNAUTHENTICATED");
  }
  mock.timers.enable({ apis: ["Date"], now: Date.now() + 9 * 60 * 60 * 1000 });
  assertError(await api(dina, "GET", "/auth/me"), 401, "UNAUTHENTICATED");
});

test("6. waktu lampau ditolak menurut WIB, bukan UTC", async () => {
  const room = await newRoom();
  // 1 Januari 17:30 UTC = 2 Januari 00:30 WIB.
  mock.timers.enable({ apis: ["Date"], now: Date.parse("2040-01-01T17:30:00Z") });
  const cookie = await login("dina@roombook.test");
  const send = (date: string, start: string, end: string) =>
    api(cookie, "POST", "/reservations", booking(room, start, end, date));
  assertError(await send("2040-01-01", "23:00", "23:30"), 400, "VALIDATION");
  assertError(await send("2040-01-02", "00:30", "02:00"), 400, "VALIDATION");
  assert.equal((await send("2040-01-02", "00:31", "02:00")).status, 201);
});

test("validasi isi reservasi", async () => {
  const good = booking(await newRoom());
  const inactive = await newRoom({ is_active: false });
  for (const wrong of [
    { date: "2040-02-30" }, { date: "2040-13-01" }, { date: "01-01-2040" }, { date: 20400101 }, { date: day(-3) },
    { start_time: "9:00" }, { start_time: "24:00" }, { end_time: null }, { start_time: "11:00" }, { start_time: "12:00" },
    { purpose: "  ab  " }, { purpose: "x".repeat(201) }, { purpose: ["abc"] },
    { room_id: "tidak-ada" }, { room_id: inactive }, { room_id: { a: 1 } },
  ]) {
    assertError(await api(dina, "POST", "/reservations", { ...good, ...wrong }), 400, "VALIDATION");
  }
  // user_id dan status dari body diabaikan.
  const res = await api(dina, "POST", "/reservations", { ...good, user_id: "user-1", status: "approved" });
  assert.equal(res.body.user_id, "user-2");
  assert.equal(res.body.status, "pending");
});

test("perubahan status yang tidak sah ditolak", async () => {
  const room = await newRoom();
  const id = await book(dina, booking(room));
  const patch = (cookie: string, target: string, status: unknown) =>
    api(cookie, "PATCH", `/reservations/${target}/status`, { status });

  assertError(await patch(admin, id, "cancelled"), 400, "VALIDATION");
  assertError(await patch(admin, "tidak-ada", "approved"), 404, "NOT_FOUND");
  assert.equal((await patch(admin, id, "approved")).body.status, "approved");
  assertError(await patch(admin, id, "rejected"), 409, "CONFLICT");
  assert.equal((await api(dina, "DELETE", `/reservations/${id}`)).status, 200);
  assertError(await api(dina, "DELETE", `/reservations/${id}`), 409, "CONFLICT");
  assertError(await api(dina, "PUT", `/reservations/${id}`, booking(room)), 409, "CONFLICT");
  assertError(await patch(admin, id, "approved"), 409, "CONFLICT");
});

test("reservasi pending yang sudah mulai hanya bisa ditolak", async () => {
  const room = await newRoom();
  const id = await book(dina, booking(room));
  mock.timers.enable({ apis: ["Date"], now: Date.parse(`${day(20)}T10:00:00+07:00`) });
  const [adminNow, dinaNow] = [await login("admin@roombook.test"), await login("dina@roombook.test")];
  assertError(await api(adminNow, "PATCH", `/reservations/${id}/status`, { status: "approved" }), 409, "CONFLICT");
  assertError(await api(dinaNow, "DELETE", `/reservations/${id}`), 409, "CONFLICT");
  assertError(await api(dinaNow, "PUT", `/reservations/${id}`, booking(room, "09:00", "11:00", day(30))), 409, "CONFLICT");
  // Sudah mulai tetapi belum selesai: ruangan masih dianggap dipakai.
  assertError(await api(adminNow, "DELETE", `/rooms/${room}`), 409, "CONFLICT");
  assert.equal((await api(adminNow, "PATCH", `/reservations/${id}/status`, { status: "rejected" })).status, 200);
});

test("7. admin tidak bisa menghapus atau menurunkan dirinya sendiri", async () => {
  assertError(await api(admin, "DELETE", "/users/user-1"), 409, "CONFLICT");
  const self = { name: "Admin RoomBook", email: "admin@roombook.test" };
  assertError(await api(admin, "PUT", "/users/user-1", { ...self, role: "user" }), 409, "CONFLICT");
  assert.equal((await api(admin, "GET", "/auth/me")).body.role, "admin");
});

test("7. ruangan yang masih dipakai tidak bisa dihapus, riwayat tampil (dihapus)", async () => {
  const room = await newRoom();
  const id = await book(dina, booking(room));
  assertError(await api(admin, "DELETE", `/rooms/${room}`), 409, "CONFLICT");
  await api(dina, "DELETE", `/reservations/${id}`);
  assert.equal((await api(admin, "DELETE", `/rooms/${room}`)).status, 204);
  assert.equal((await api(dina, "GET", `/reservations/${id}`)).body.room_name, "(dihapus)");
});

test("ruangan nonaktif: reservasi lama tetap berlaku, tetapi tidak bisa dipilih lagi", async () => {
  const room = await newRoom();
  const id = await book(dina, booking(room));
  const off = { name: "Ruang Tes", building: "T", capacity: 10, facilities: [], is_active: false };
  assert.equal((await api(admin, "PUT", `/rooms/${room}`, off)).body.is_active, false);

  assertError(await api(dina, "GET", `/rooms/${room}`), 404, "NOT_FOUND");
  assert.equal((await api(admin, "GET", `/rooms/${room}`)).status, 200);
  assert.ok(!(await api(dina, "GET", "/rooms")).body.some((r: any) => r.id === room));
  assert.ok((await api(admin, "GET", "/rooms")).body.some((r: any) => r.id === room));

  assertError(await api(dina, "PUT", `/reservations/${id}`, booking(room)), 400, "VALIDATION");
  assert.equal((await api(admin, "PATCH", `/reservations/${id}/status`, { status: "approved" })).status, 200);
  assert.equal((await api(dina, "PUT", `/reservations/${id}`, booking(await newRoom()))).status, 200);
});

test("validasi ruangan", async () => {
  const good = { name: "R", building: "T", capacity: 10, facilities: ["AC"] };
  for (const wrong of [{ name: "" }, { building: 1 }, { capacity: "10" }, { capacity: 1.5 }, { capacity: 0 }, { facilities: "AC" }, { facilities: [1] }, { is_active: "true" }]) {
    assertError(await api(admin, "POST", "/rooms", { ...good, ...wrong }), 400, "VALIDATION");
  }
});

test("cari ruangan kosong", async () => {
  const busy = await newRoom({ capacity: 500 });
  const free = await newRoom({ capacity: 500 });
  await newRoom({ capacity: 500, is_active: false });
  await book(dina, booking(busy));
  const search = (query: string) => api(budi, "GET", `/rooms/available?${query}`);

  const found = await search(`date=${day(20)}&start=10:00&end=12:00&capacity=500`);
  assert.deepEqual(found.body.map((r: any) => [r.id, r.available]), [[free, true], [busy, false]]);
  const adjacent = await search(`date=${day(20)}&start=11:00&end=12:00&capacity=`);
  assert.equal(adjacent.body.find((r: any) => r.id === busy).available, true);
  for (const query of ["", `date=${day(-2)}&start=09:00&end=11:00`, `date=${day(20)}&start=11:00&end=09:00`, `date=${day(20)}&start=09:00&end=11:00&capacity=-1`]) {
    assertError(await search(query), 400, "VALIDATION");
  }
});

test("filter daftar reservasi", async () => {
  const own = (await api(admin, "GET", "/reservations")).body;
  assert.ok(own.every((r: any) => r.user_id === "user-1"));
  const pending = (await api(admin, "GET", "/reservations?scope=all&status=pending")).body;
  assert.ok(pending.length > 0 && pending.every((r: any) => r.status === "pending"));
  assertError(await api(admin, "GET", "/reservations?status=apa"), 400, "VALIDATION");
});

test("kelola pengguna: ubah diri sendiri, ganti role, dan hapus", async () => {
  const account = { name: "Sari", email: "sari@kampus.test", password: "rahasia-123" };
  const { body: created } = await api(admin, "POST", "/users", { ...account, role: "user" });
  assertError(await api(admin, "POST", "/users", { ...account, email: "x@kampus.test" }), 400, "VALIDATION");
  assert.deepEqual((await api(admin, "GET", "/users?q=SARI@")).body, [created]);

  const path = `/users/${created.id}`;
  let sari = await login(account.email, account.password);
  const profile = { name: "Sari Dewi", email: "Sari@Kampus.test" };
  assertError(await api(sari, "PUT", path, { ...profile, role: "admin" }), 403, "FORBIDDEN");
  assertError(await api(sari, "PUT", path, { ...profile, email: "dina@roombook.test" }), 409, "CONFLICT");
  assertError(await api(sari, "PUT", path, { ...profile, password: "pendek" }), 400, "VALIDATION");
  // Kata sandi kosong berarti tetap, kata sandi terisi berarti diganti.
  assert.equal((await api(sari, "PUT", path, { ...profile, role: "user", password: "" })).body.name, "Sari Dewi");
  await login(account.email, account.password);
  assert.equal((await api(sari, "PUT", path, { ...profile, password: "rahasia-baru" })).status, 200);
  sari = await login(account.email, "rahasia-baru");

  // Role dibaca dari data, jadi token lama langsung mendapat hak admin.
  assert.equal((await api(admin, "PUT", path, { ...profile, role: "admin" })).body.role, "admin");
  assert.equal((await api(sari, "GET", "/users")).status, 200);

  const reservation = await book(sari, booking(await newRoom()));
  assertError(await api(admin, "DELETE", path), 409, "CONFLICT");
  await api(admin, "PATCH", `/reservations/${reservation}/status`, { status: "rejected" });
  assert.equal((await api(admin, "DELETE", path)).status, 204);
  assertError(await api(sari, "GET", "/auth/me"), 401, "UNAUTHENTICATED");
  assert.equal((await api(admin, "GET", `/reservations/${reservation}`)).body.user_name, "(dihapus)");
});

test("production tanpa rahasia menolak menyala", () => {
  const full = { JWT_SECRET: "x", SEED_PASSWORD: "x" };
  for (const name of ["JWT_SECRET", "SEED_PASSWORD"]) {
    const result = spawnSync(process.execPath, ["src/server.ts"], {
      cwd: `${import.meta.dirname}/..`,
      env: { ...process.env, ...full, [name]: "", NODE_ENV: "production", PORT: "0" },
      encoding: "utf8",
      timeout: 60_000,
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, new RegExp(name));
  }
});
