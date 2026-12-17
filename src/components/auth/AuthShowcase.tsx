import { motion } from "framer-motion";
import { Footprints, Gem, Shirt, Tag } from "lucide-react";
import { SHOP_NAME } from "@/components/layout/nav";

const TILES = [
  { icon: Shirt, color: "var(--cat-framboise)", label: "Femme", x: "8%", y: "12%", r: "-6deg", delay: 0 },
  { icon: Footprints, color: "var(--cat-ocre)", label: "Chaussures", x: "54%", y: "7%", r: "5deg", delay: 0.8 },
  { icon: Shirt, color: "var(--cat-bleu)", label: "Homme", x: "62%", y: "33%", r: "-3deg", delay: 1.6 },
  { icon: Gem, color: "var(--cat-sauge)", label: "Accessoires", x: "26%", y: "36%", r: "4deg", delay: 2.4 },
];

const WORDS = ["Nouveautés", "Friperie", "Sneakers", "Lin", "Denim", "Cuir", "Maille", "Soldes", "Pièces uniques"];

/** Panneau éditorial animé de l'écran de connexion (ordinateur). */
export function AuthShowcase() {
  return (
    <div className="relative hidden overflow-hidden border-r border-border bg-surface-muted md:flex md:flex-col md:justify-between md:p-12">
      <div className="relative z-10 flex items-center gap-2.5">
        <span className="grid size-9 place-items-center rounded-xl bg-accent font-display text-xl italic text-accent-foreground">
          {SHOP_NAME.charAt(0)}
        </span>
        <span className="text-sm font-semibold">{SHOP_NAME}</span>
      </div>

      <div className="pointer-events-none absolute inset-0">
        {TILES.map((t, i) => (
          <motion.div
            key={t.label}
            initial={{ opacity: 0, scale: 0.6, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.12, type: "spring", stiffness: 200, damping: 18 }}
            className="absolute"
            style={{ left: t.x, top: t.y }}
          >
            <div
              className="animate-float flex w-36 flex-col gap-3 rounded-2xl border border-border bg-surface p-3 shadow-[0_20px_40px_-24px_rgb(0_0_0/0.35)]"
              style={{ ["--r" as string]: t.r, animationDelay: `${t.delay}s` }}
            >
              <div
                className="grid aspect-square place-items-center rounded-xl"
                style={{ background: `color-mix(in oklab, ${t.color} 16%, var(--surface))`, color: t.color }}
              >
                <t.icon className="size-10 stroke-[1.3]" />
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium">
                  <span className="size-2 rounded-full" style={{ background: t.color }} />
                  {t.label}
                </span>
                <Tag className="size-3.5 text-subtle-foreground" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="relative z-10">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-6xl leading-[0.95] tracking-tight"
        >
          Chaque pièce,
          <br />
          <span className="italic text-accent">à sa place.</span>
        </motion.p>
        <p className="mt-6 max-w-sm text-sm text-muted-foreground">
          Stock, réservations et ventes de la boutique, synchronisés entre la réserve et le comptoir.
        </p>
        <div className="-mx-12 mt-10 overflow-hidden border-y border-border py-3">
          <div className="animate-marquee flex w-max gap-8 whitespace-nowrap font-display text-2xl italic text-muted-foreground">
            {[...WORDS, ...WORDS].map((w, i) => (
              <span key={i} className="flex items-center gap-8">
                {w}
                <span className="size-1.5 rounded-full bg-accent" />
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
