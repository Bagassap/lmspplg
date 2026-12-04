import { isAppModeNow } from "./pwaInstall";

export function temaTersimpan(): "dark" | "light" | null {
  try {
    const saved = localStorage.getItem("theme");
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

export function temaGelapTersimpan(): boolean {
  const saved = temaTersimpan();
  if (saved) return saved === "dark";
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  } catch {
    return false;
  }
}

export function terapkanTema(): boolean {
  const saved = temaTersimpan();
  const dark = saved ? saved === "dark" : isAppModeNow() || temaGelapTersimpan();
  document.documentElement.classList.toggle("dark", dark);
  return dark;
}

export function aturTema(dark: boolean) {
  try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
  document.documentElement.classList.toggle("dark", dark);
  window.dispatchEvent(new Event("lms-tema"));
}
