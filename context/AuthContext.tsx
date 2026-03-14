"use client";

import { createContext, useContext, useState, useSyncExternalStore, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface User {
  id: string;
  email: string;
  role: "OPS" | "FINANCE";
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const emptySubscribe = () => () => {};

function useHasMounted() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const hasMounted = useHasMounted();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const router = useRouter();

  // Read from localStorage only after mount (client-side)
  const resolvedUser = hasMounted
    ? user ?? (() => {
        const saved = localStorage.getItem("user");
        return saved ? JSON.parse(saved) : null;
      })()
    : null;

  const resolvedToken = hasMounted
    ? token ?? localStorage.getItem("token")
    : null;

  const loading = !hasMounted;

  const login = async (email: string, password: string) => {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || "Login failed");
    }

    const data = await res.json();
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    router.push("/payouts");
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    toast.success("Logged out successfully");
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user: resolvedUser, token: resolvedToken, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
