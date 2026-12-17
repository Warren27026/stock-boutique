import { useMemo, useRef } from "react";
import { Receipt } from "lucide-react";
import { ArticleCollection } from "@/components/articles/ArticleCollection";
import { FiltersBar } from "@/components/articles/FiltersBar";
import { ExportMenu } from "@/components/dashboard/ExportMenu";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageTransition } from "@/components/layout/PageTransition";
import { EmptyState } from "@/components/ui/empty-state";
import { useArticles } from "@/context/ArticlesContext";
import { useFilteredArticles } from "@/hooks/useFilteredArticles";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { formatMoney } from "@/lib/utils";
import type { ArticleFilters, ViewMode } from "@/types/article";

const SALES_FILTERS: ArticleFilters = { search: "", statut: "Vendu", categories: [], tailles: [], sort: "sold-recent" };

export function SalesPage() {
  const { articles, loading } = useArticles();
  const [filters, setFilters] = useLocalStorage<ArticleFilters>("sales-filters", SALES_FILTERS);
  const [view, setView] = useLocalStorage<ViewMode>("sales-view", "list");
  const searchRef = useRef<HTMLInputElement>(null);

  const sold = useMemo(() => articles.filter((a) => a.statut === "Vendu"), [articles]);
  const results = useFilteredArticles(sold, { ...filters, statut: "Vendu" });
  const total = useMemo(() => results.reduce((s, a) => s + (a.prix_vendu_reel ?? 0) * a.quantite, 0), [results]);

  useHotkeys({
    "/": () => searchRef.current?.focus(),
    v: () => setView(view === "grid" ? "list" : "grid"),
  });

  return (
    <PageTransition>
      <PageHeader
        eyebrow="Historique"
        title="Ventes"
        description={
          loading ? undefined : (
            <span className="num">
              {formatMoney(total)} encaissés sur {results.length} vente{results.length > 1 ? "s" : ""}
            </span>
          )
        }
        actions={<ExportMenu articles={articles} />}
      />

      <FiltersBar
        ref={searchRef}
        articles={sold}
        filters={{ ...filters, statut: "Vendu" }}
        onChange={(f) => setFilters({ ...f, statut: "Vendu" })}
        view={view}
        onViewChange={setView}
        resultCount={results.length}
        statuses={["Vendu"]}
      />

      <div className="mt-4">
        {!loading && results.length === 0 ? (
          <EmptyState
            icon={<Receipt />}
            title={sold.length ? "Aucune vente ne correspond" : "Aucune vente enregistrée"}
            description={
              sold.length
                ? "Modifiez la recherche ou les filtres."
                : "Depuis le stock, touchez « Vendre » sur un article pour enregistrer une vente."
            }
          />
        ) : (
          <ArticleCollection articles={results} view={view} loading={loading} />
        )}
      </div>
    </PageTransition>
  );
}
