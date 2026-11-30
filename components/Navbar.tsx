"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Wallet, CheckSquare, Globe2, Command, Lock } from "lucide-react";
import type { CommandView } from "@/lib/types";

interface NavbarProps {
  activeView: CommandView;
  onChangeView: (view: CommandView) => void;
}

const NAV_ITEMS: {
  id: CommandView;
  label: string;
  shortLabel: string;
  icon: typeof Wallet;
}[] = [
  { id: "finance", label: "Keuangan", shortLabel: "Keuangan", icon: Wallet },
  { id: "activity", label: "Daily Activity", shortLabel: "Aktivitas", icon: CheckSquare },
  { id: "news", label: "Radar Tren", shortLabel: "Tren", icon: Globe2 },
];

export default function Navbar({ activeView, onChangeView }: NavbarProps) {
  const router = useRouter();
  const [locking, setLocking] = useState(false);

  const handleLock = async () => {
    if (locking) return;
    setLocking(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/unlock");
      router.refresh();
    } finally {
      setLocking(false);
    }
  };

  return (
    <header className="sticky top-2.5 z-40 w-full px-3 sm:top-3 sm:px-6">
      <div className="liquid-glass-nav animate-nav-enter mx-auto flex max-w-6xl flex-col gap-3 rounded-3xl px-4 py-3 lg:flex-row lg:items-center lg:justify-between sm:px-5">
        {/* Brand + Mobile Lock Button */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="neu-card-sm brand-emblem group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-blue-600 transition-transform duration-300 hover:scale-105">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500/15 to-indigo-500/15 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <Command className="relative h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold tracking-tight text-slate-800 sm:text-lg">
                Personal Command Center
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
                <span className="truncate">Keuangan · Aktivitas · Radar Tren</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLock}
            disabled={locking}
            title="Kunci aplikasi"
            aria-label="Kunci aplikasi"
            className="neu-btn flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 hover:text-blue-600 disabled:opacity-50 sm:hidden"
          >
            <Lock className="h-4 w-4" />
          </button>
        </div>

        {/* Single Clean 3-View Navigation + Desktop Lock Button */}
        <div className="flex items-center gap-2.5">
          <nav
            aria-label="Navigasi utama"
            className="nav-track neu-inset grid flex-1 grid-cols-3 gap-1.5 rounded-2xl p-1.5 lg:w-[350px] lg:flex-none"
          >
            <span aria-hidden="true" className="nav-indicator" style={{ transform: `translateX(calc(${NAV_ITEMS.findIndex((item) => item.id === activeView)} * (100% + 6px)))` }} />
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeView(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all duration-200 sm:gap-2 sm:px-3 sm:text-sm ${
                    isActive
                      ? "text-blue-700"
                      : "text-slate-600 hover:text-slate-800"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                      isActive ? "scale-105 text-blue-600" : "text-slate-500"
                    }`}
                  />
                  <span className="truncate">{item.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleLock}
            disabled={locking}
            title="Kunci aplikasi"
            aria-label="Kunci aplikasi"
            className="neu-btn hidden h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-slate-500 hover:text-blue-600 disabled:opacity-50 sm:flex"
          >
            <Lock className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
