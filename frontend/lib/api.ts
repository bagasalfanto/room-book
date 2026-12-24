export type Room = {
  id: string;
  name: string;
  building: string;
  capacity: number;
  facilities: string[];
  is_active: boolean;
};

export type AvailableRoom = Room & { available: boolean };

export type User = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
};

export type ReservationStatus = "pending" | "approved" | "rejected" | "cancelled";

export type Reservation = {
  id: string;
  room_id: string;
  user_id: string;
  date: string; // "YYYY-MM-DD"
  start_time: string; // "HH:mm"
  end_time: string; // "HH:mm"
  purpose: string;
  status: ReservationStatus;
  room_name: string;
  user_name: string;
};

export class ApiError extends Error {
  constructor(
    public status: number, // 0 = server tidak terjangkau
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const UNREACHABLE = "Server tidak bisa dihubungi. Periksa koneksi, lalu coba lagi.";

/** Satu-satunya fungsi fetch. Contoh: `api<Room[]>("/rooms")`, `api<Room>("/rooms", { method: "POST", body: {...} })`. */
export async function api<T = void>(
  path: string,
  { method = "GET", body }: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK", UNREACHABLE);
  }

  if (res.status === 204) return undefined as T;

  // Proxy Next.js menjawab teks biasa kalau back-end mati.
  const data = await res.json().catch(() => undefined);
  if (res.ok && data !== undefined) return data as T;

  // 401 dari /auth/login berarti kata sandi salah, bukan sesi habis. Halaman publik tetap terbuka untuk tamu.
  if (res.status === 401 && path !== "/auth/login" && !["/login", "/register", "/tim"].includes(location.pathname)) {
    location.replace("/login");
  }
  throw new ApiError(res.status, data?.error?.code ?? "UNREACHABLE", data?.error?.message ?? UNREACHABLE);
}

/** Pesan yang aman ditampilkan ke pengguna dari error apa pun. */
export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "Terjadi kesalahan. Coba lagi.";
}
