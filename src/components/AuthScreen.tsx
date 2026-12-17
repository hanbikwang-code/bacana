"use client";

import { useState } from "react";
import { CalendarDays, Sparkles, Users, Lock } from "lucide-react";

export function AuthScreen({ onSuccess }: { onSuccess: () => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login" ? { email, password } : { name, email, password }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memproses permintaan.");
        return;
      }
      onSuccess();
    } catch {
      setError("Terjadi kesalahan koneksi.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (!res.ok) {
        setError("Gagal memuat akun demo.");
        return;
      }
      onSuccess();
    } catch {
      setError("Terjadi kesalahan koneksi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-rose-50 via-pink-50 to-sky-50 p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-white rounded-3xl shadow-2xl shadow-rose-200 border border-rose-100 overflow-hidden">
        <div className="bg-gradient-to-br from-rose-400 via-pink-400 to-rose-500 text-white p-8 flex flex-col justify-between relative overflow-hidden">
          {/* decorative circles */}
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10" />
          <div className="absolute -bottom-16 -left-10 w-56 h-56 rounded-full bg-white/10" />

          <div className="relative">
            <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
              <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <CalendarDays className="w-5 h-5" />
              </div>
              <span>Bacana</span>
            </div>
            <h1 className="text-2xl font-bold mt-6 leading-snug">
              Satu Kalender untuk Agenda Pribadi &amp; Semua Grup Anda
            </h1>
            <p className="text-rose-100 text-sm mt-3 leading-relaxed">
              Pantau kegiatan pribadi dan berbagai kelompok sekaligus dalam
              tampilan bulanan yang rapi, lengkap dengan kontrol privasi,
              polling tanggal, dan ruang diskusi.
            </p>
          </div>

          <div className="relative space-y-3 mt-8 text-sm text-rose-50">
            <div className="flex items-center gap-3 bg-white/10 rounded-xl px-3 py-2.5">
              <Lock className="w-4 h-4 shrink-0 text-rose-200" />
              <span>Agenda Private, Busy-Only, atau Group Shared</span>
            </div>
            <div className="flex items-center gap-3 bg-white/10 rounded-xl px-3 py-2.5">
              <Users className="w-4 h-4 shrink-0 text-rose-200" />
              <span>Multi-grup dengan Role Admin, Member, &amp; Viewer</span>
            </div>
            <div className="flex items-center gap-3 bg-white/10 rounded-xl px-3 py-2.5">
              <Sparkles className="w-4 h-4 shrink-0 text-amber-300" />
              <span>Polling jadwal, RSVP, General Chat &amp; Event Chat</span>
            </div>
          </div>
        </div>

        <div className="p-8 flex flex-col justify-center">
          <div className="flex gap-1.5 mb-6 bg-rose-50 p-1 rounded-xl border border-rose-100">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                mode === "login"
                  ? "bg-rose-500 text-white shadow-sm"
                  : "text-rose-500 hover:bg-rose-100"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                mode === "register"
                  ? "bg-rose-500 text-white shadow-sm"
                  : "text-rose-500 hover:bg-rose-100"
              }`}
            >
              Daftar Akun
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Misal: Budi Santoso"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="w-full px-3.5 py-2.5 rounded-xl border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
              />
            </div>

            {error && (
              <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition shadow-md shadow-rose-200"
            >
              {loading
                ? "Memproses..."
                : mode === "login"
                ? "Masuk ke Kalender"
                : "Buat Akun"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-rose-50">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={loading}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-medium rounded-xl transition flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Coba Akun Demo (Data Lengkap)</span>
            </button>
            <p className="text-[11px] text-slate-400 text-center mt-2">
              Langsung masuk sebagai Budi dengan 2 grup, agenda pribadi,
              polling, dan contoh chat.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
