import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  format,
  hint,
  icon,
  loading,
  index = 0,
  tone,
  color,
}: {
  label: string;
  value: number;
  format: (n: number) => string;
  hint?: ReactNode;
  icon?: ReactNode;
  loading?: boolean;
  index?: number;
  tone?: "positive" | "negative";
  /** Couleur de la pastille d'icône (variable CSS). */
  color?: string;
}) {
  const c = color ?? "var(--accent)";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -3 }}
      className="group relative flex flex-col justify-between gap-4 overflow-hidden rounded-xl border border-border bg-surface p-4 transition-shadow hover:shadow-[0_14px_30px_-18px_rgb(0_0_0/0.35)] md:p-5"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-10 size-28 rounded-full opacity-60 blur-2xl transition-opacity group-hover:opacity-100"
        style={{ background: `color-mix(in oklab, ${c} 22%, transparent)` }}
      />
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        {icon && (
          <span
            className="relative grid size-8 place-items-center rounded-lg [&_svg]:size-4"
            style={{ background: `color-mix(in oklab, ${c} 14%, var(--surface))`, color: c }}
          >
            {icon}
          </span>
        )}
      </div>
      <div className="relative">
        {loading ? (
          <Skeleton className="h-8 w-28" />
        ) : (
          <AnimatedNumber
            value={value}
            format={format}
            className={cn(
              "num block text-[19px] font-semibold leading-none tracking-tight sm:text-[24px] lg:text-[22px] xl:text-[28px]",
              tone === "positive" && "text-stock",
              tone === "negative" && "text-defaut",
            )}
          />
        )}
        {hint && <div className="mt-2 text-xs text-muted-foreground">{hint}</div>}
      </div>
    </motion.div>
  );
}
