import { useRef, useState } from "react";
import { ClipboardCheck, PackageOpen, Plus } from "lucide-react";
import { InventorySheet } from "@/components/articles/InventorySheet";
import { ArticleCollection } from "@/components/articles/ArticleCollection";
import { DEFAULT_FILTERS, FiltersBar } from "@/components/articles/FiltersBar";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageTransition } from "@/components/layout/PageTransition";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Kbd } from "@/components/ui/kbd";
import { ExportMenu } from "@/components/dashboard/ExportMenu";
import { useArticles } from "@/context/ArticlesContext";
import { useUI } from "@/context/UIContext";
import { useFilteredArticles } from "@/hooks/useFilteredArticles";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { ArticleFilters, ViewMode } from "@/types/article";

export function StockPage() {
  const { articles, loading, error, refresh } = useArticles();
  const { openCreate } = useUI();
  const [filters, setFilters] = useLocalStorage<ArticleFilters>("stock-filters", DEFAULT_FILTERS);
  const [view, setView] = useLocalStorage<ViewMode>("stock-view", "grid");
  const searchRef = useRef<HTMLInputElement>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const results = useFilteredArticles(articles, filters);

  useHotkeys({
    "/": () => searchRef.current?.focus(),
    v: () => setView(view === "grid" ? "list" : "grid"),
  });

  return (
    <PageTransition>
      <PageHeader
        eyebrow="Catalogue"
        title="Stock"
        actions={
          <>
            <Button variant="secondary" onClick={() => setInventoryOpen(true)}><ClipboardCheck /> Inventaire</Button>
            <ExportMenu articles={articles} compact />
            <Button onClick={() => openCreate()} variant="accent" className="hidden md:inline-flex">
              <Plus />
              Ajouter
              <Kbd className="border-current/20 bg-white/15 text-current">N</Kbd>
            </Button>
          </>
        }
      />

      <InventorySheet open={inventoryOpen} onClose={() => setInventoryOpen(false)} />

      <FiltersBar
        ref={searchRef}
        articles={articles}
        filters={filters}
        onChange={setFilters}
        view={view}
        onViewChange={setView}
        resultCount={results.length}
      />

      <div className="mt-4">
        {error ? (
          <EmptyState
            title="Impossible de charger le stock"
            description={error}
            action={<Button variant="secondary" onClick={() => void refresh()}>Réessayer</Button>}
          />
        ) : !loading && articles.length === 0 ? (
          <EmptyState
            icon={<PackageOpen />}
            title="Votre réserve est vide"
            description="Ajoutez votre premier article : une photo, un prix, une taille."
            action={
              <Button onClick={() => openCreate()} variant="accent">
                <Plus />
                Ajouter un article
              </Button>
            }
          />
        ) : !loading && results.length === 0 ? (
          <EmptyState
            title="Aucun article ne correspond"
            description="Essayez une autre recherche ou retirez un filtre."
            action={
              <Button variant="secondary" onClick={() => setFilters(DEFAULT_FILTERS)}>
                Réinitialiser les filtres
              </Button>
            }
          />
        ) : (
          <ArticleCollection articles={results} view={view} loading={loading} />
        )}
      </div>
    </PageTransition>
  );
}
