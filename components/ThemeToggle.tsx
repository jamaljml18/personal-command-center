"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const label = theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap";

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    toggleTheme({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      aria-pressed={theme === "dark"}
      title={label}
      className={`neu-btn theme-toggle relative flex shrink-0 cursor-pointer items-center justify-center text-slate-500 hover:text-blue-600 dark:text-slate-300 dark:hover:text-amber-300 ${className}`}
    >
      <Moon aria-hidden="true" className="theme-icon theme-icon-moon absolute h-4 w-4" />
      <Sun aria-hidden="true" className="theme-icon theme-icon-sun absolute h-4 w-4" />
    </button>
  );
}
