"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, ApiError, errorMessage, type User } from "@/lib/api";

type AuthState = {
  /** `undefined` = belum diketahui, `null` = tamu. */
  user?: User | null;
  /** Terisi kalau sesi gagal diperiksa, misalnya back-end mati. */
  error?: string;
};

type Auth = AuthState & {
  /** Ambil ulang pengguna dari server. Panggil setelah login atau setelah profil berubah. */
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({});

  const refresh = useCallback(
    () =>
      api<User>("/auth/me").then(
        (user) => setState({ user }),
        (error) => {
          if (error instanceof ApiError && error.status === 401) setState({ user: null });
          else setState((s) => (s.user ? s : { error: errorMessage(error) }));
        },
      ),
    [],
  );

  async function logout() {
    await api("/auth/logout", { method: "POST" });
    setState({ user: null });
  }

  useEffect(() => {
    refresh();
  }, [refresh]);

  return <AuthContext value={{ ...state, refresh, logout }}>{children}</AuthContext>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth harus dipakai di dalam AuthProvider");
  return auth;
}
