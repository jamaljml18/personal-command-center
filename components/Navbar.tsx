"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Wallet, CheckSquare, Globe2, Command, Lock } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import type { CommandView } from "@/lib/types";

interface NavbarProps {
  activeView: CommandView;
  onChangeView: (view: CommandView) => void;
}

const NAV_ITEMS: { id: CommandView; label: string; icon: typeof Wallet }[] = [
  { id: "finance", label: "Keuangan", icon: Wallet },
  { id: "activity", label: "Aktivitas", icon: CheckSquare },
  { id: "news", label: "Tren", icon: Globe2 },
];

function NavbarActions({ locking, onLock, className }: {
  locking: boolean;
  onLock: () => void;
  className: string;
}) {
  return (
    <div className={`shrink-0 items-center gap-2 ${className}`}>
      <ThemeToggle className="h-9 w-9 rounded-xl sm:h-10 sm:w-10 sm:rounded-2xl" />
      <button
        type="button"
        onClick={onLock}
        disabled={locking}
        title="Kunci aplikasi"
        aria-label="Kunci aplikasi"
        className="neu-btn flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-50 sm:h-10 sm:w-10 sm:rounded-2xl"
      >
        <Lock className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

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
    <header className="sticky top-2 z-40 w-full px-3 sm:top-3 sm:px-6">
      <div className="liquid-glass-nav animate-nav-enter mx-auto flex max-w-6xl flex-col gap-2.5 rounded-3xl px-3.5 py-2.5 sm:gap-3 sm:px-5 sm:py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center justify-between gap-2.5 lg:flex-1">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <div className="neu-card-sm brand-emblem group relative flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-blue-600 transition-transform duration-300 hover:scale-105 dark:text-blue-400 sm:h-10 sm:w-10">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <Command className="relative h-[18px] w-[18px] transition-transform duration-300 group-hover:rotate-12 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-extrabold tracking-tight text-slate-800 dark:text-slate-100 sm:text-lg">
                Personal Command Center
              </h1>
              <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-slate-500 dark:text-slate-400 sm:text-[11px]">
                <span className="animate-soft-pulse inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                <span className="truncate">Keuangan · Aktivitas · Radar Tren</span>
              </div>
            </div>
          </div>
          <NavbarActions locking={locking} onLock={handleLock} className="flex sm:hidden" />
        </div>

        <div className="flex items-center gap-2.5">
          <nav
            aria-label="Navigasi utama"
            className="nav-track neu-inset grid flex-1 grid-cols-3 gap-1.5 rounded-2xl p-1.5 lg:w-[350px] lg:flex-none"
          >
            <span
              aria-hidden="true"
              className="nav-indicator"
              style={{ transform: `translateX(calc(${NAV_ITEMS.findIndex((item) => item.id === activeView)} * (100% + 6px)))` }}
            />
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeView(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition-colors duration-200 sm:gap-2 sm:px-3 sm:text-sm ${
                    isActive
                      ? "text-blue-700 dark:text-blue-300"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-100"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                      isActive ? "scale-105 text-blue-600 dark:text-blue-400" : "text-slate-500 dark:text-slate-400"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
          <NavbarActions locking={locking} onLock={handleLock} className="hidden sm:flex" />
        </div>
      </div>
    </header>
  );
}
