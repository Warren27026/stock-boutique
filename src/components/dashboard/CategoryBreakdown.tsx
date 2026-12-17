import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories } from "@/context/CategoriesContext";
import { formatMoney } from "@/lib/utils";
import type { CategoryShare } from "@/lib/stats";

const MAX_ROWS = 6;

/** Répartition du CA par catégorie : barres horizontales étiquetées (l'identité passe par le texte). */
export function CategoryBreakdown({ data, loading }: { data: CategoryShare[]; loading: boolean }) {
  const cat = useCategories();
  if (loading) {
    return (
      <div className="space-y-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    );
  }
  if (!data.length) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Aucune vente sur la période.</p>;
  }

  let rows = data;
  if (data.length > MAX_ROWS) {
    const rest = data.slice(MAX_ROWS - 1);
    rows = [
      ...data.slice(0, MAX_ROWS - 1),
      {
        nom: `Autres (${rest.length})`,
        ca: rest.reduce((s, d) => s + d.ca, 0),
        unites: rest.reduce((s, d) => s + d.unites, 0),
        part: rest.reduce((s, d) => s + d.part, 0),
      },
    ];
  }
  const max = Math.max(...rows.map((d) => d.ca), 1);

  return (
    <ul className="space-y-4">
      {rows.map((d, i) => {
        const isOther = i === MAX_ROWS - 1 && data.length > MAX_ROWS;
        const color = isOther ? "var(--subtle-foreground)" : cat.color(d.nom);
        return (
          <li key={d.nom} title={`${d.nom} : ${formatMoney(d.ca)} · ${d.unites} article(s)`}>
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="flex min-w-0 items-center gap-2 font-medium">
                <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />
                <span className="truncate">{d.nom}</span>
              </span>
              <span className="num shrink-0 text-muted-foreground">
                {formatMoney(d.ca)}
                <span className="ml-2 inline-block w-10 text-right text-subtle-foreground">
                  {Math.round(d.part * 100)} %
                </span>
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-muted">
              <motion.div
                className="h-full rounded-full"
                style={{ background: color }}
                initial={{ width: 0 }}
                animate={{ width: `${(d.ca / max) * 100}%` }}
                transition={{ delay: 0.1 + i * 0.06, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
            <p className="num mt-1 text-[11px] text-subtle-foreground">
              {d.unites} article{d.unites > 1 ? "s" : ""} vendu{d.unites > 1 ? "s" : ""}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
