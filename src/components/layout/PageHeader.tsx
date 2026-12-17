import type { ReactNode } from "react";
import { motion } from "framer-motion";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  const words = title.split(" ");
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-4 md:mb-8">
      <div>
        {eyebrow && (
          <motion.p
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-subtle-foreground"
          >
            <span className="size-1.5 rounded-full bg-accent" />
            {eyebrow}
          </motion.p>
        )}
        <h1 className="mt-1 font-display text-[38px] leading-[1.05] tracking-tight md:text-[44px]" aria-label={title}>
          {words.map((w, i) => (
            <span key={i} className="inline-block overflow-hidden pb-1 align-bottom" aria-hidden>
              <motion.span
                className="inline-block"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ delay: 0.04 + i * 0.07, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                {w}
                {i < words.length - 1 && "\u00a0"}
              </motion.span>
            </span>
          ))}
        </h1>
        {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
