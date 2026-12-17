import { forwardRef } from "react";
import { motion } from "framer-motion";
import { CircleCheck, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import { useArticleActions } from "@/hooks/useArticleActions";
import { useUI } from "@/context/UIContext";
import { useCategories } from "@/context/CategoriesContext";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import type { Article } from "@/types/article";
import { ArticleImage } from "./ArticleImage";
import { StatusBadge } from "./StatusBadge";

/** Ligne compacte pour la vue liste (tableau dense sur ordinateur, liste sur téléphone). */
export const ArticleRow = forwardRef<HTMLDivElement, { article: Article }>(({ article }, ref) => {
  const { openDetail, openEdit, openSell } = useUI();
  const { changeStatus, remove } = useArticleActions();
  const cat = useCategories();
  const sold = article.statut === "Vendu";
  const price = sold ? article.prix_vendu_reel : article.prix_affiche;
  const discounted = sold && article.prix_vendu_reel !== null && article.prix_vendu_reel < article.prix_affiche;

  return (
    <motion.div
      ref={ref}
      layout="position"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      role="row"
      onClick={() => openDetail(article)}
      className="group grid cursor-pointer grid-cols-[44px_1fr_auto] items-center gap-3 border-b border-border px-3 py-2.5 transition-colors last:border-b-0 hover:bg-surface-muted/60 md:grid-cols-[44px_minmax(0,2.4fr)_minmax(0,1.2fr)_64px_56px_96px_140px_36px] md:gap-4 md:px-4"
    >
      <ArticleImage
        src={article.photo_url}
        alt=""
        categorie={article.categorie}
        dimmed={sold}
        className="size-11 rounded-lg border border-border"
        iconClassName="size-4"
      />

      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{article.nom}</p>
        <p className="truncate text-xs text-muted-foreground md:hidden">
          {[cat.short(article.categorie), article.taille, article.couleur].filter(Boolean).join(" · ")}
          {article.quantite > 1 && ` · ×${article.quantite}`}
        </p>
        <p className="hidden truncate text-xs text-muted-foreground md:block">
          {article.couleur ?? "—"}
          {sold && ` · vendu le ${formatDate(article.sold_at)}`}
        </p>
      </div>

      <p className="hidden items-center gap-2 truncate text-[13px] text-muted-foreground md:flex">
        <span className="size-2 shrink-0 rounded-full" style={{ background: cat.color(article.categorie) }} />
        <span className="truncate">{article.categorie}</span>
      </p>
      <p className="hidden text-[13px] md:block">{article.taille ?? "—"}</p>
      <p className="num hidden text-[13px] md:block">{article.quantite}</p>

      <div className="text-right md:text-left">
        <p className={cn("num text-sm font-semibold", discounted && "text-stock")}>{formatMoney(price)}</p>
        {discounted && (
          <p className="num text-[11px] text-subtle-foreground line-through">{formatMoney(article.prix_affiche)}</p>
        )}
        <div className="mt-1 md:hidden" onClick={(e) => e.stopPropagation()}>
          <StatusBadge article={article} short onChange={(s) => void changeStatus(article, s)} />
        </div>
      </div>

      <div className="hidden md:block" onClick={(e) => e.stopPropagation()}>
        <StatusBadge article={article} short onChange={(s) => void changeStatus(article, s)} />
      </div>

      <div className="hidden md:block" onClick={(e) => e.stopPropagation()}>
        <Menu
          align="end"
          label="Actions"
          items={[
            ...(!sold
              ? [{ key: "sell", label: "Marquer comme vendu", icon: <CircleCheck />, onSelect: () => openSell(article) }]
              : []),
            { key: "edit", label: "Modifier", icon: <Pencil />, onSelect: () => openEdit(article) },
            { key: "del", label: "Supprimer", icon: <Trash2 />, tone: "danger" as const, onSelect: () => void remove(article) },
          ]}
          trigger={(props) => (
            <button
              type="button"
              {...props}
              aria-label="Actions"
              className="grid size-8 place-items-center rounded-lg text-muted-foreground opacity-0 transition-[opacity,background-color] hover:bg-surface-muted hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100 aria-expanded:opacity-100"
            >
              <MoreHorizontal className="size-4" />
            </button>
          )}
        />
      </div>
    </motion.div>
  );
});
ArticleRow.displayName = "ArticleRow";
