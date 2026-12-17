import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface MenuItem {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  onSelect: () => void;
  tone?: "default" | "danger";
  disabled?: boolean;
  active?: boolean;
}

/** Menu contextuel positionné sous son déclencheur, rendu en portail. */
export function Menu({
  trigger,
  items,
  align = "start",
  label,
}: {
  trigger: (props: { onClick: (e: React.MouseEvent) => void; "aria-expanded": boolean }) => ReactNode;
  items: MenuItem[];
  align?: "start" | "end";
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });

  useLayoutEffect(() => {
    if (!open || !anchor.current) return;
    const r = anchor.current.getBoundingClientRect();
    const menuW = 240;
    let left = align === "end" ? r.right - menuW : r.left;
    left = Math.max(8, Math.min(left, window.innerWidth - menuW - 8));
    const estimatedH = items.length * 36 + 16;
    const top = r.bottom + estimatedH + 8 > window.innerHeight ? r.top - estimatedH - 6 : r.bottom + 6;
    setPos({ top, left, width: menuW });
  }, [open, align, items.length]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      if (e instanceof MouseEvent || e instanceof TouchEvent) {
        const t = e.target as Node;
        if (panel.current?.contains(t) || anchor.current?.contains(t)) return;
      }
      e.stopPropagation();
      setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    document.addEventListener("keydown", close, true);
    window.addEventListener("resize", onScroll);
    window.addEventListener("scroll", onScroll, true);
    panel.current?.querySelector<HTMLElement>("button:not([disabled])")?.focus();
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
      document.removeEventListener("keydown", close, true);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  return (
    <>
      <span ref={anchor} className="inline-flex">
        {trigger({
          onClick: (e) => {
            e.stopPropagation();
            setOpen((o) => !o);
          },
          "aria-expanded": open,
        })}
      </span>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={panel}
              role="menu"
              aria-label={label}
              initial={{ opacity: 0, scale: 0.96, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.1 } }}
              transition={{ type: "spring", stiffness: 520, damping: 34 }}
              style={{ top: pos.top, left: pos.left, width: pos.width }}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
                e.preventDefault();
                const btns = Array.from(panel.current?.querySelectorAll<HTMLElement>("button:not([disabled])") ?? []);
                const i = btns.indexOf(document.activeElement as HTMLElement);
                const next = e.key === "ArrowDown" ? (i + 1) % btns.length : (i - 1 + btns.length) % btns.length;
                btns[next]?.focus();
              }}
              className="fixed z-[90] origin-top rounded-xl border border-border bg-surface p-1 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.3)]"
            >
              {items.map((item) => (
                <button
                  key={item.key}
                  role="menuitem"
                  type="button"
                  disabled={item.disabled}
                  onClick={() => {
                    setOpen(false);
                    item.onSelect();
                  }}
                  className={cn(
                    "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors focus:outline-none disabled:opacity-40",
                    item.tone === "danger"
                      ? "text-defaut hover:bg-defaut-bg focus:bg-defaut-bg"
                      : "hover:bg-surface-muted focus:bg-surface-muted",
                    item.active && "font-medium",
                  )}
                >
                  {item.icon && <span className="flex text-muted-foreground [&_svg]:size-4">{item.icon}</span>}
                  <span className="flex-1">{item.label}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
