export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "pcc-theme";

export function resolveTheme(saved: string | null, systemDark: boolean): Theme {
  return saved === "light" || saved === "dark" ? saved : systemDark ? "dark" : "light";
}

// Apply before the page is painted; storage may be unavailable in private contexts.
export const themeInitScript = `(function(){var saved=null;try{saved=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}var dark=saved==="dark"||(saved!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",dark)})()`;
