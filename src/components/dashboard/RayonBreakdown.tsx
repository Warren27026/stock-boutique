import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { RAYON_COLOR } from "@/lib/categories";
import { formatEUR } from "@/lib/utils";
import type { RayonShare } from "@/lib/stats";

/** Répartition du CA par rayon : barres horizontales étiquetées (l'identité passe par le texte). */
export function RayonBreakdown({ data, loading }: { data: RayonShare[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="space-y-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    );
  }
  const max = Math.max(...data.map((d) => d.ca), 0);
  const empty = max === 0;

  return (
    <ul className="space-y-4">
      {data.map((d, i) => (
        <li key={d.rayon} title={`${d.rayon} : ${formatEUR(d.ca)} · ${d.unites} article(s)`}>
          <div className="flex items-baseline justify-between text-[13px]">
            <span className="flex items-center gap-2 font-medium">
              <span className="size-2 rounded-full" style={{ background: RAYON_COLOR[d.rayon] }} />
              {d.rayon}
            </span>
            <span className="num text-muted-foreground">
              {formatEUR(d.ca)}
              <span className="ml-2 inline-block w-10 text-right text-subtle-foreground">
                {Math.round(d.part * 100)} %
              </span>
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-muted">
            <motion.div
              className="h-full rounded-full"
              style={{ background: RAYON_COLOR[d.rayon] }}
              initial={{ width: 0 }}
              animate={{ width: empty ? "0%" : `${(d.ca / max) * 100}%` }}
              transition={{ delay: 0.1 + i * 0.06, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <p className="num mt-1 text-[11px] text-subtle-foreground">
            {d.unites} article{d.unites > 1 ? "s" : ""} vendu{d.unites > 1 ? "s" : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}
