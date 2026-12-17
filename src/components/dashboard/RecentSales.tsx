import { ArticleImage } from "@/components/articles/ArticleImage";
import { Skeleton } from "@/components/ui/skeleton";
import { useUI } from "@/context/UIContext";
import { formatMoney, relativeDate } from "@/lib/utils";
import type { Article } from "@/types/article";

export function RecentSales({ sales, loading }: { sales: Article[]; loading: boolean }) {
  const { openDetail } = useUI();
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-11 w-full" />
        ))}
      </div>
    );
  }
  if (!sales.length) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Aucune vente pour l'instant.</p>;
  }
  return (
    <ul className="-mx-2">
      {sales.map((a) => (
        <li key={a.id}>
          <button
            type="button"
            onClick={() => openDetail(a)}
            className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-surface-muted"
          >
            <ArticleImage
              src={a.photo_url}
              alt=""
              categorie={a.categorie}
              className="size-10 shrink-0 rounded-md"
              iconClassName="size-4"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{a.nom}</p>
              <p className="text-xs text-muted-foreground">
                {relativeDate(a.sold_at)}
                {a.quantite > 1 && ` · ×${a.quantite}`}
              </p>
            </div>
            <span className="num text-sm font-semibold">{formatMoney((a.prix_vendu_reel ?? 0) * a.quantite)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
