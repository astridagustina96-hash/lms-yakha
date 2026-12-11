"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, LogIn, KeyRound, User } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, password }),
    });

    const result = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok || !result.user) {
      return alert(result.error || "ID Pengguna atau Kata Sandi salah.");
    }

    if (result.user.role === "admin") {
      router.push("/admin");
    } else if (result.user.role === "guru") {
      router.push("/pembelajaran/ruang-guru");
    } else {
      router.push("/pembelajaran");
    }
  };

  return (
    <div className="min-h-[85vh] bg-slate-50 flex items-center justify-center px-4 py-12 text-slate-900">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center mx-auto">
            <GraduationCap className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Portal Login LMS</h1>
          <p className="text-xs text-slate-500">
            Masukkan ID Pengguna (NIS / NIP / ID Admin) dan Kata Sandi Anda.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              ID Pengguna (NIS / NIP / ID Admin)
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                required
                placeholder="Masukkan ID Anda..."
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full border rounded-xl pl-10 pr-3.5 py-3 text-sm focus:outline-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Kata Sandi (Password)
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border rounded-xl pl-10 pr-3.5 py-3 text-sm focus:outline-blue-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-xl text-sm font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            {loading ? "Memverifikasi Akun..." : "Masuk ke Portal"}
          </button>
        </form>
      </div>
    </div>
  );
}