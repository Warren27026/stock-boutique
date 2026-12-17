import { useCallback, useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const listeners = new Set<() => void>();

function read(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function apply(next: Theme) {
  document.documentElement.classList.toggle("dark", next === "dark");
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((m) => m.setAttribute("content", next === "dark" ? "#09090B" : "#FAFAFA"));
  try {
    localStorage.setItem("theme", next);
  } catch {
    /* stockage indisponible : le thème reste valable pour la session */
  }
  listeners.forEach((l) => l());
}

/** Thème partagé par toute l'application (classe .dark sur <html>). */
export function useTheme() {
  const theme = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => "light" as Theme,
  );
  const setTheme = useCallback((t: Theme) => apply(t), []);
  const toggle = useCallback(() => apply(read() === "dark" ? "light" : "dark"), []);
  return { theme, setTheme, toggle };
}
