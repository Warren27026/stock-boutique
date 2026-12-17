import type { ButtonHTMLAttributes } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function Chip({
  active,
  className,
  children,
  dot,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; dot?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground",
        className,
      )}
      {...props}
    >
      {dot && !active && <span className="size-2 rounded-full" style={{ background: dot }} />}
      {active && (
        <motion.span initial={{ scale: 0, width: 0 }} animate={{ scale: 1, width: "auto" }}>
          <Check className="size-3.5" strokeWidth={2.5} />
        </motion.span>
      )}
      {children}
    </button>
  );
}
