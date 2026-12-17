import { useEffect, useRef } from "react";
import { isTypingTarget } from "@/lib/utils";

type HotkeyMap = Record<string, (e: KeyboardEvent) => void>;

/**
 * Raccourcis clavier simples. Clés : "n", "/", "v", "escape", "mod+k".
 * Ignorés quand on tape dans un champ (sauf "escape").
 */
export function useHotkeys(map: HotkeyMap, enabled = true): void {
  const ref = useRef(map);
  ref.current = map;

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const combo = `${e.metaKey || e.ctrlKey ? "mod+" : ""}${key}`;
      const handler = ref.current[combo];
      if (!handler) return;
      if (key !== "escape" && !combo.startsWith("mod+") && isTypingTarget(e.target)) return;
      if (!combo.startsWith("mod+") && (e.metaKey || e.ctrlKey || e.altKey)) return;
      e.preventDefault();
      handler(e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}
