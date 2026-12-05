"use client";

import ThemeToggle from "@/components/ThemeToggle";
import GlassAtmosphere from "@/components/GlassAtmosphere";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Command, Eye, EyeOff, Lock, ShieldCheck, Unlock } from "lucide-react";

export default function UnlockPage() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim() || loading) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const json = (await res.json()) as { authenticated?: boolean; error?: string };

      if (!res.ok || !json.authenticated) {
        throw new Error(json.error || "PIN salah. Silakan coba lagi.");
      }

      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memverifikasi PIN.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="command-canvas flex min-h-screen items-center justify-center px-4 py-10">
      <GlassAtmosphere />
      <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeToggle className="h-10 w-10 rounded-2xl" />
      </div>

      {/* Liquid Glass Lock Card */}
      <div className="liquid-glass liquid-glass-interactive lock-card animate-view-enter relative z-10 w-full max-w-md rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-2 rounded-3xl bg-gradient-to-br from-blue-500/25 via-indigo-500/20 to-teal-400/20 blur-xl dark:from-blue-400/30 dark:via-indigo-500/25 dark:to-teal-400/25"
            />
            <div className="neu-card-sm brand-emblem group relative flex h-14 w-14 items-center justify-center rounded-2xl text-blue-600 transition-transform duration-300 hover:scale-105 dark:text-blue-400">
              <Command className="h-7 w-7 transition-transform duration-300 group-hover:rotate-12" />
            </div>
          </div>

          <h1 className="mt-5 text-xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100 sm:text-2xl">
            Personal Command Center
          </h1>
          <p className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 sm:text-sm">
            Masukkan PIN / Passcode untuk membuka akses dashboard pribadi Anda.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="access-pin"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300"
            >
              <Lock className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              PIN / Passcode Akses
            </label>
            <div className="relative">
              <input
                id="access-pin"
                type={showPin ? "text" : "password"}
                required
                autoFocus
                autoComplete="current-password"
                placeholder="Masukkan PIN rahasia..."
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="neu-input w-full rounded-2xl py-3 pr-11 pl-4 text-sm font-semibold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                aria-label={showPin ? "Sembunyikan PIN" : "Tampilkan PIN"}
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-slate-400 transition-colors hover:text-slate-700 dark:hover:text-slate-200"
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="animate-shake rounded-2xl border border-rose-200/80 bg-rose-50/80 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !pin.trim()}
            className="neu-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Unlock className="h-4 w-4" />
            {loading ? "Memverifikasi..." : "Buka Akses"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-center gap-1.5 border-t border-white/70 dark:border-white/10 pt-4 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Cookie terenkripsi HttpOnly · Sesi berlaku 24 jam</span>
        </div>
      </div>
    </div>
  );
}
