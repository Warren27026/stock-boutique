import { motion } from "framer-motion";
import { ArticleImage } from "@/components/articles/ArticleImage";
import { Skeleton } from "@/components/ui/skeleton";
import type { TopItem } from "@/lib/stats";
import { formatMoney } from "@/lib/utils";

const MEDALS = ["🥇", "🥈", "🥉"];

export function TopSellers({ items, loading }: { items: TopItem[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-11 w-full" />
        ))}
      </div>
    );
  }
  if (!items.length) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Pas encore de ventes sur la période.</p>;
  }
  const max = items[0]?.unites ?? 1;
  return (
    <ol className="space-y-3">
      {items.map((t, i) => (
        <motion.li
          key={t.nom}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.05 * i }}
          className="flex items-center gap-3"
        >
          <span className="w-6 shrink-0 text-center text-lg leading-none">
            {MEDALS[i] ?? <span className="num text-sm text-subtle-foreground">{i + 1}</span>}
          </span>
          <ArticleImage
            src={t.photo_url}
            alt=""
            categorie={t.categorie}
            className="size-10 shrink-0 rounded-lg"
            iconClassName="size-4"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-sm font-medium">{t.nom}</p>
              <p className="num shrink-0 text-xs text-muted-foreground">{formatMoney(t.ca)}</p>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                <motion.div
                  className="h-full rounded-full bg-accent"
                  initial={{ width: 0 }}
                  animate={{ width: `${(t.unites / max) * 100}%` }}
                  transition={{ delay: 0.15 + 0.06 * i, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <span className="num w-14 shrink-0 text-right text-[11px] text-subtle-foreground">
                {t.unites} vendu{t.unites > 1 ? "s" : ""}
              </span>
            </div>
          </div>
        </motion.li>
      ))}
    </ol>
  );
}
