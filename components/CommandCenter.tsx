"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import FinanceModule from "@/components/FinanceModule";
import ActivityModule from "@/components/ActivityModule";
import NewsRadarModule from "@/components/NewsRadarModule";
import type { CommandView } from "@/lib/types";

export default function CommandCenter() {
  const [activeView, setActiveView] = useState<CommandView>("finance");

  return (
    <div className="command-canvas">
      {/* Soft Animated Ambient Radial Orbs for Glassmorphism Depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="ambient-orb-blue absolute -top-28 -left-24 h-[28rem] w-[28rem] rounded-full blur-3xl" />
        <div className="ambient-orb-indigo absolute top-1/4 -right-28 h-[32rem] w-[32rem] rounded-full blur-3xl" />
        <div className="ambient-orb-teal absolute -bottom-28 left-1/3 h-[26rem] w-[26rem] rounded-full blur-3xl" />
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar activeView={activeView} onChangeView={setActiveView} />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 sm:py-10">
          <div key={activeView} className="animate-view-enter">
            {activeView === "finance" && <FinanceModule />}
            {activeView === "activity" && <ActivityModule />}
            {activeView === "news" && <NewsRadarModule />}
          </div>
        </main>

        <footer className="mx-auto w-full max-w-6xl px-4 py-6 text-center text-xs font-medium text-slate-500/90 sm:px-6">
          Personal Command Center
        </footer>
      </div>
    </div>
  );
}
