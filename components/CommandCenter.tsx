"use client";

import { useState } from "react";
import GlassAtmosphere from "@/components/GlassAtmosphere";
import Navbar from "@/components/Navbar";
import FinanceModule from "@/components/FinanceModule";
import ActivityModule from "@/components/ActivityModule";
import NewsRadarModule from "@/components/NewsRadarModule";
import type { CommandView } from "@/lib/types";

export default function CommandCenter() {
  const [activeView, setActiveView] = useState<CommandView>("finance");

  return (
    <div className="command-canvas">
      <a href="#main-content" className="sr-only z-50 rounded-xl bg-white dark:bg-slate-900 px-5 py-3 font-semibold text-blue-700 dark:text-blue-300 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Langsung ke konten</a>
      <GlassAtmosphere />

      {/* Foreground Content */}
      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar activeView={activeView} onChangeView={setActiveView} />

        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-5 sm:px-6 sm:py-9">
          <div key={activeView} className="animate-view-enter">
            {activeView === "finance" && <FinanceModule />}
            {activeView === "activity" && <ActivityModule />}
            {activeView === "news" && <NewsRadarModule />}
          </div>
        </main>

        <footer className="dashboard-footer mx-auto w-full max-w-6xl px-4 py-6 text-center text-xs font-medium text-slate-500/90 dark:text-slate-400/90 sm:px-6">
          Personal Command Center
        </footer>
      </div>
    </div>
  );
}
