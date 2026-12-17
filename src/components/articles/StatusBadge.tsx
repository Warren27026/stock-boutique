import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, CircleCheck, Clock, PackageCheck, RotateCcw, Undo2 } from "lucide-react";
import { Menu, type MenuItem } from "@/components/ui/menu";
import { STATUS_SHORT } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Article, StatutArticle } from "@/types/article";

const TONE: Record<StatutArticle, string> = {
  "En stock": "border-stock-border bg-stock-bg text-stock",
  Réservé: "border-reserve-border bg-reserve-bg text-reserve",
  Vendu: "border-vendu-border bg-vendu-bg text-vendu",
  "Retourné / Défectueux": "border-defaut-border bg-defaut-bg text-defaut",
};

const DOT: Record<StatutArticle, string> = {
  "En stock": "bg-stock",
  Réservé: "bg-reserve",
  Vendu: "bg-vendu",
  "Retourné / Défectueux": "bg-defaut",
};

export function StatusPill({
  statut,
  className,
  short,
}: {
  statut: StatutArticle;
  className?: string;
  short?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full border px-2 text-xs font-medium",
        TONE[statut],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", DOT[statut])} />
      {short ? STATUS_SHORT[statut] : statut}
    </span>
  );
}

/** Badge cliquable : ouvre le menu de changement de statut. */
export function StatusBadge({
  article,
  onChange,
  short,
  className,
}: {
  article: Article;
  onChange: (statut: StatutArticle) => void;
  short?: boolean;
  className?: string;
}) {
  const s = article.statut;
  const items: MenuItem[] =
    s === "Vendu"
      ? [
          {
            key: "restock",
            label: "Annuler la vente (remettre en stock)",
            icon: <Undo2 />,
            onSelect: () => onChange("En stock"),
          },
          {
            key: "return",
            label: "Retour client / défectueux",
            icon: <RotateCcw />,
            onSelect: () => onChange("Retourné / Défectueux"),
          },
        ]
      : [
          {
            key: "sell",
            label: "Marquer comme vendu",
            icon: <CircleCheck />,
            onSelect: () => onChange("Vendu"),
          },
          {
            key: "stock",
            label: "En stock",
            icon: <PackageCheck />,
            onSelect: () => onChange("En stock"),
            disabled: s === "En stock",
          },
          {
            key: "reserve",
            label: "Réservé",
            icon: <Clock />,
            onSelect: () => onChange("Réservé"),
            disabled: s === "Réservé",
          },
          {
            key: "defaut",
            label: "Retourné / Défectueux",
            icon: <RotateCcw />,
            onSelect: () => onChange("Retourné / Défectueux"),
            disabled: s === "Retourné / Défectueux",
          },
        ];

  return (
    <Menu
      label="Changer le statut"
      items={items}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          className={cn(
            "group inline-flex h-7 items-center gap-1.5 rounded-full border pl-2 pr-1.5 text-xs font-medium transition-[filter,transform] hover:brightness-95 active:scale-95 dark:hover:brightness-125",
            TONE[s],
            className,
          )}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={s}
              className="flex items-center gap-1.5"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <motion.span
                className={cn("size-1.5 rounded-full", DOT[s])}
                initial={{ scale: 2.4 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 18 }}
              />
              {short ? STATUS_SHORT[s] : s}
            </motion.span>
          </AnimatePresence>
          <ChevronDown className="size-3 opacity-60 transition-transform group-aria-expanded:rotate-180" />
        </button>
      )}
    />
  );
}
