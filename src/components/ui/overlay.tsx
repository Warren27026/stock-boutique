import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "framer-motion";
import { X } from "lucide-react";
import { useIsDesktop } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";

type Variant = "drawer" | "dialog";

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  /** drawer : tiroir à droite sur ordinateur ; dialog : fenêtre centrée. Les deux deviennent une bottom sheet sur téléphone. */
  variant?: Variant;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  /** Plein écran sur mobile (formulaires longs). */
  fullHeightMobile?: boolean;
}

const spring = { type: "spring", stiffness: 380, damping: 36, mass: 0.9 } as const;

let openCount = 0;
/** Pile des overlays ouverts : seul le dernier ouvert réagit au clavier. */
const stack: symbol[] = [];
function lockScroll() {
  openCount += 1;
  if (openCount === 1) {
    const w = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    document.body.style.paddingRight = w > 0 ? `${w}px` : "";
  }
}
function unlockScroll() {
  openCount = Math.max(0, openCount - 1);
  if (openCount === 0) {
    document.body.style.overflow = "";
    document.body.style.paddingRight = "";
  }
}

export function Overlay({
  open,
  onClose,
  variant = "drawer",
  title,
  description,
  children,
  footer,
  className,
  fullHeightMobile,
}: OverlayProps) {
  const isDesktop = useIsDesktop();
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);
  const drag = useDragControls();

  useEffect(() => {
    if (!open) return;
    restoreFocus.current = document.activeElement as HTMLElement | null;
    lockScroll();
    const token = Symbol("overlay");
    stack.push(token);
    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== token) return;
      if (e.key === "Escape") {
        if (document.querySelector('[role="menu"]')) return; // le menu ouvert se ferme d'abord
        e.stopPropagation();
        onClose();
      }
      if (e.key === "Tab" && panelRef.current) {
        const nodes = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey, true);
    const t = window.setTimeout(() => {
      const target = panelRef.current?.querySelector<HTMLElement>("[data-autofocus]") ?? panelRef.current;
      target?.focus({ preventScroll: true });
    }, 60);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      window.clearTimeout(t);
      const i = stack.indexOf(token);
      if (i !== -1) stack.splice(i, 1);
      unlockScroll();
      restoreFocus.current?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  const mobile = !isDesktop;
  const asDrawer = !mobile && variant === "drawer";
  const asDialog = !mobile && variant === "dialog";

  const motionProps = mobile
    ? { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%" } }
    : asDrawer
      ? { initial: { x: "100%" }, animate: { x: 0 }, exit: { x: "100%" } }
      : {
          initial: { opacity: 0, scale: 0.96, y: 8 },
          animate: { opacity: 1, scale: 1, y: 0 },
          exit: { opacity: 0, scale: 0.97, y: 4 },
        };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60]">
          <motion.div
            className="absolute inset-0 bg-overlay backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <div
            className={cn(
              "pointer-events-none absolute inset-0 flex",
              mobile && "items-end pb-[calc(5rem+env(safe-area-inset-bottom))]",
              asDrawer && "justify-end",
              asDialog && "items-center justify-center p-6",
            )}
          >
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              tabIndex={-1}
              {...motionProps}
              transition={spring}
              drag={mobile ? "y" : false}
              dragListener={false}
              dragControls={drag}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={mobile ? onDragEnd : undefined}
              className={cn(
                "pointer-events-auto flex flex-col bg-surface outline-none",
                mobile &&
                  cn(
                    "w-full max-h-[calc(100dvh-5rem-env(safe-area-inset-bottom))] rounded-t-2xl border-t border-border",
                    fullHeightMobile ? "h-[94dvh]" : "h-auto",
                  ),
                asDrawer && "h-full w-full max-w-[480px] border-l border-border",
                asDialog &&
                  "max-h-[85vh] w-full max-w-md rounded-2xl border border-border shadow-[0_24px_60px_-20px_rgb(0_0_0/0.35)]",
                className,
              )}
            >
              {mobile && (
                <div
                  className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-2.5 active:cursor-grabbing"
                  onPointerDown={(e) => drag.start(e)}
                >
                  <span className="h-1 w-10 rounded-full bg-border-strong" />
                </div>
              )}
              {(title || description) && (
                <div
                  className={cn("flex shrink-0 items-start justify-between gap-4 px-5", mobile ? "pb-3 pt-1" : "py-4")}
                  onPointerDown={mobile ? (e) => drag.start(e) : undefined}
                >
                  <div className="min-w-0">
                    {title && <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>}
                    {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Fermer"
                    className="-mr-1.5 grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
                  >
                    <X className="size-[18px]" />
                  </button>
                </div>
              )}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
              {footer && (
                <div className="shrink-0 border-t border-border bg-surface px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                  {footer}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
