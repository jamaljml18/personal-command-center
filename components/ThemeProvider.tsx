"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { resolveTheme, THEME_STORAGE_KEY, type Theme } from "@/lib/theme";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const preference = useRef<Theme | null>(null);

  const applyTheme = useCallback((next: Theme, suppressTransitions = false) => {
    const root = document.documentElement;
    if (suppressTransitions) {
      root.classList.add("theme-switching");
    }
    root.classList.toggle("dark", next === "dark");
    setTheme(next);
    if (suppressTransitions) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          root.classList.remove("theme-switching");
        });
      });
    }
  }, []);

  useEffect(() => {
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      /* Use system preference. */
    }
    preference.current = saved === "light" || saved === "dark" ? saved : null;
    applyTheme(resolveTheme(saved, system.matches), false);

    const onSystemChange = () => {
      if (preference.current === null) applyTheme(resolveTheme(null, system.matches), true);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
      if (event.storageArea !== null && event.storageArea !== window.localStorage) return;
      const value = event.key === null ? null : event.newValue;
      preference.current = value === "light" || value === "dark" ? value : null;
      applyTheme(resolveTheme(value, system.matches), true);
    };
    system.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      system.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [applyTheme]);

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    preference.current = next;
    applyTheme(next, true);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* Keep the choice for this session. */
    }
  }, [theme, applyTheme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}
