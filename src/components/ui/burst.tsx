import { motion } from "framer-motion";

const COLORS = ["var(--accent)", "var(--cat-bleu)", "var(--cat-framboise)", "var(--cat-ocre)", "var(--cat-sauge)"];

/** Petite explosion de confettis autour d'un élément (vente réussie). */
export function Burst({ count = 18 }: { count?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      {Array.from({ length: count }).map((_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1);
        const dist = 46 + (i % 3) * 18;
        const size = 5 + (i % 3) * 2;
        return (
          <motion.span
            key={i}
            className={i % 3 === 0 ? "absolute rounded-[2px]" : "absolute rounded-full"}
            style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, background: COLORS[i % COLORS.length] }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 0.4, rotate: 0 }}
            animate={{
              x: Math.cos(angle) * dist,
              y: Math.sin(angle) * dist + 14,
              opacity: 0,
              scale: 1,
              rotate: 180 + i * 20,
            }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
          />
        );
      })}
    </div>
  );
}
