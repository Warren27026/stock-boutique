import { forwardRef, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutGrid, Rows3, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Overlay } from "@/components/ui/overlay";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { SORT_OPTIONS, STATUS_SHORT, compareSizes } from "@/lib/constants";
import { useCategories } from "@/context/CategoriesContext";
import { cn } from "@/lib/utils";
import type { Article, ArticleFilters, SortKey, StatusFilter, ViewMode } from "@/types/article";

export const DEFAULT_FILTERS: ArticleFilters = {
  search: "",
  statut: "Tous",
  categories: [],
  tailles: [],
  sort: "recent",
};

interface Props {
  articles: Article[];
  filters: ArticleFilters;
  onChange: (f: ArticleFilters) => void;
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
  resultCount: number;
  statuses?: StatusFilter[];
}

export const FiltersBar = forwardRef<HTMLInputElement, Props>(
  ({ articles, filters, onChange, view, onViewChange, resultCount, statuses }, searchRef) => {
    const [sheetOpen, setSheetOpen] = useState(false);
    const cat = useCategories();
    const set = <K extends keyof ArticleFilters>(k: K, v: ArticleFilters[K]) => onChange({ ...filters, [k]: v });

    const statusOptions = useMemo(() => {
      const list: StatusFilter[] = statuses ?? ["Tous", "En stock", "Réservé", "Vendu", "Retourné / Défectueux"];
      return list.map((s) => ({
        value: s,
        label: s === "Tous" ? "Tous" : STATUS_SHORT[s],
        count: s === "Tous" ? articles.length : articles.filter((a) => a.statut === s).length,
      }));
    }, [articles, statuses]);

    const sizes = useMemo(() => {
      const set = new Set<string>();
      for (const a of articles) {
        if (!a.taille) continue;
        if (filters.categories.length && !filters.categories.includes(a.categorie)) continue;
        set.add(a.taille.toUpperCase());
      }
      return [...set].sort(compareSizes);
    }, [articles, filters.categories]);

    const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
    const advancedCount = filters.categories.length + filters.tailles.length + (filters.sort !== "recent" ? 1 : 0);
    const anyFilter = advancedCount > 0 || filters.search || filters.statut !== "Tous";

    const advanced = (
      <>
        <FilterGroup label="Catégorie">
          {cat.categories.map((c) => (
            <Chip
              key={c.id}
              dot={cat.color(c.nom)}
              active={filters.categories.includes(c.nom)}
              onClick={() => set("categories", toggle(filters.categories, c.nom))}
            >
              {cat.short(c.nom)}
            </Chip>
          ))}
        </FilterGroup>
        {sizes.length > 0 && (
          <FilterGroup label="Taille / pointure">
            {sizes.map((s) => (
              <Chip
                key={s}
                active={filters.tailles.includes(s)}
                onClick={() => set("tailles", toggle(filters.tailles, s))}
                className="num"
              >
                {s}
              </Chip>
            ))}
          </FilterGroup>
        )}
      </>
    );

    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <Input
              ref={searchRef}
              type="search"
              placeholder="Nom, taille, couleur…"
              value={filters.search}
              onChange={(e) => set("search", e.target.value)}
              leading={<Search />}
              trailing={
                filters.search ? (
                  <button
                    type="button"
                    aria-label="Effacer"
                    onClick={() => set("search", "")}
                    className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-surface-muted"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : (
                  <Kbd className="mr-1 hidden md:inline-flex">/</Kbd>
                )
              }
            />
          </div>

          <Button
            variant="secondary"
            size="icon"
            aria-label="Filtres"
            onClick={() => setSheetOpen(true)}
            className="relative size-11 shrink-0 md:hidden"
          >
            <SlidersHorizontal />
            {advancedCount > 0 && (
              <span className="num absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-foreground text-[10px] font-semibold text-background">
                {advancedCount}
              </span>
            )}
          </Button>

          <div className="hidden w-48 md:block">
            <Select value={filters.sort} onChange={(e) => set("sort", e.target.value as SortKey)} aria-label="Trier">
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>

          <ViewToggle view={view} onChange={onViewChange} />
        </div>

        <div className="-mx-4 overflow-x-auto px-4 scrollbar-none md:mx-0 md:px-0">
          <Segmented options={statusOptions} value={filters.statut} onChange={(v) => set("statut", v)} />
        </div>

        <div className="hidden space-y-2.5 md:block">{advanced}</div>

        <div className="flex h-5 items-center justify-between text-[13px] text-muted-foreground">
          <span className="num">
            {resultCount} article{resultCount > 1 ? "s" : ""}
          </span>
          <AnimatePresence>
            {anyFilter && (
              <motion.button
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => onChange({ ...DEFAULT_FILTERS, statut: statuses ? statuses[0] ?? "Tous" : "Tous" })}
                className="font-medium text-foreground underline-offset-4 hover:underline"
              >
                Réinitialiser
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <Overlay
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="Filtres"
          footer={
            <div className="flex gap-2.5">
              <Button
                variant="secondary"
                size="lg"
                className="flex-1"
                onClick={() => onChange({ ...filters, categories: [], tailles: [], sort: "recent" })}
              >
                Effacer
              </Button>
              <Button size="lg" className="flex-[2]" onClick={() => setSheetOpen(false)}>
                Voir {resultCount} article{resultCount > 1 ? "s" : ""}
              </Button>
            </div>
          }
        >
          <div className="space-y-5 px-5 pb-5">
            <FilterGroup label="Trier par">
              {SORT_OPTIONS.map((o) => (
                <Chip key={o.value} active={filters.sort === o.value} onClick={() => set("sort", o.value)}>
                  {o.label}
                </Chip>
              ))}
            </FilterGroup>
            {advanced}
          </div>
        </Overlay>
      </div>
    );
  },
);
FiltersBar.displayName = "FiltersBar";

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
      <span className="w-32 shrink-0 text-xs font-medium text-muted-foreground">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

export function ViewToggle({ view, onChange }: { view: ViewMode; onChange: (v: ViewMode) => void }) {
  const items: { value: ViewMode; icon: typeof LayoutGrid; label: string }[] = [
    { value: "grid", icon: LayoutGrid, label: "Vue grille" },
    { value: "list", icon: Rows3, label: "Vue liste" },
  ];
  return (
    <div className="flex h-11 shrink-0 items-center gap-0.5 rounded-lg border border-border bg-surface-muted/60 p-0.5 md:h-10">
      {items.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={view === value}
          title={`${label} (V)`}
          onClick={() => onChange(value)}
          className={cn(
            "relative grid h-full w-9 place-items-center rounded-md transition-colors",
            view === value ? "text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {view === value && (
            <motion.span
              layoutId="view-toggle"
              className="absolute inset-0 rounded-md border border-border bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.05)]"
              transition={{ type: "spring", stiffness: 500, damping: 38 }}
            />
          )}
          <Icon className="relative size-4" />
        </button>
      ))}
    </div>
  );
}
