"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { resolveTheme, THEME_STORAGE_KEY, type Theme } from "@/lib/theme";

interface ThemeOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: (origin?: ThemeOrigin) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const preference = useRef<Theme | null>(null);

  const applyTheme = useCallback((next: Theme) => {
    document.documentElement.classList.toggle("dark", next === "dark");
    setTheme(next);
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
    applyTheme(resolveTheme(saved, system.matches));

    const onSystemChange = () => {
      if (preference.current === null) applyTheme(resolveTheme(null, system.matches));
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
      if (event.storageArea !== null && event.storageArea !== window.localStorage) return;
      const value = event.key === null ? null : event.newValue;
      preference.current = value === "light" || value === "dark" ? value : null;
      applyTheme(resolveTheme(value, system.matches));
    };
    system.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      system.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [applyTheme]);

  const toggleTheme = useCallback(
    (origin?: ThemeOrigin) => {
      const next: Theme = theme === "dark" ? "light" : "dark";
      preference.current = next;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        /* Keep the choice for this session. */
      }

      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const docWithTransition = document as Document & {
        startViewTransition?: (cb: () => void) => void;
      };

      if (!prefersReduced && typeof docWithTransition.startViewTransition === "function") {
        const x = origin?.x ?? window.innerWidth - 48;
        const y = origin?.y ?? 36;
        const maxRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );
        const root = document.documentElement;
        root.style.setProperty("--theme-x", `${x}px`);
        root.style.setProperty("--theme-y", `${y}px`);
        root.style.setProperty("--theme-r", `${Math.ceil(maxRadius)}px`);
        docWithTransition.startViewTransition(() => {
          applyTheme(next);
        });
        return;
      }

      applyTheme(next);
    },
    [theme, applyTheme]
  );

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
