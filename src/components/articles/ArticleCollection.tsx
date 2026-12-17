import { AnimatePresence, motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import type { Article, ViewMode } from "@/types/article";
import { ArticleCard } from "./ArticleCard";
import { ArticleRow } from "./ArticleRow";

const PAGE_LIMIT = 240;

export function ArticleCollection({
  articles,
  view,
  loading,
}: {
  articles: Article[];
  view: ViewMode;
  loading: boolean;
}) {
  if (loading) return <CollectionSkeleton view={view} />;
  const shown = articles.slice(0, PAGE_LIMIT);

  return (
    <>
    <AnimatePresence mode="wait" initial={false}>
      {view === "grid" ? (
        <motion.div
          key="grid"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
          className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((a, i) => (
              <ArticleCard key={a.id} article={a} index={i} />
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <motion.div
          key="list"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
          role="table"
          className="overflow-hidden rounded-xl border border-border bg-surface"
        >
          <div
            role="row"
            className="hidden grid-cols-[44px_minmax(0,2.4fr)_minmax(0,1.2fr)_64px_56px_96px_140px_36px] gap-4 border-b border-border bg-surface-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground md:grid"
          >
            <span />
            <span>Article</span>
            <span>Catégorie</span>
            <span>Taille</span>
            <span>Qté</span>
            <span>Prix</span>
            <span>Statut</span>
            <span />
          </div>
          <AnimatePresence initial={false}>
            {shown.map((a) => (
              <ArticleRow key={a.id} article={a} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
    {articles.length > PAGE_LIMIT && (
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {PAGE_LIMIT} articles affichés sur {articles.length}. Affinez la recherche pour voir les autres.
      </p>
    )}
    </>
  );
}

function CollectionSkeleton({ view }: { view: ViewMode }) {
  if (view === "grid") {
    return (
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i}>
            <Skeleton className="aspect-[4/5] w-full rounded-xl" />
            <Skeleton className="mt-3 h-3.5 w-3/4" />
            <Skeleton className="mt-2 h-3 w-1/2" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
          <Skeleton className="size-11 rounded-lg" />
          <div className="flex-1">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="mt-2 h-3 w-1/4" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}
