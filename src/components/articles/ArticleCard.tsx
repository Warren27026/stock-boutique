import { forwardRef } from "react";
import { motion } from "framer-motion";
import { CircleCheck } from "lucide-react";
import { useArticleActions } from "@/hooks/useArticleActions";
import { useUI } from "@/context/UIContext";
import { useCategories } from "@/context/CategoriesContext";
import { cn, formatMoney, relativeDate } from "@/lib/utils";
import type { Article } from "@/types/article";
import { ArticleImage } from "./ArticleImage";
import { StatusBadge } from "./StatusBadge";

/** Carte façon lookbook pour la vue grille. */
export const ArticleCard = forwardRef<HTMLDivElement, { article: Article; index?: number }>(({ article, index = 0 }, ref) => {
  const { openDetail, openSell } = useUI();
  const { changeStatus } = useArticleActions();
  const cat = useCategories();
  const sold = article.statut === "Vendu";
  const discounted = sold && article.prix_vendu_reel !== null && article.prix_vendu_reel < article.prix_affiche;

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 380, damping: 30, delay: Math.min(index, 14) * 0.035 }}
      className="group relative flex flex-col"
    >
      <motion.button
        type="button"
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
        onClick={() => openDetail(article)}
        className="relative block overflow-hidden rounded-xl border border-border bg-surface text-left transition-shadow hover:shadow-[0_18px_36px_-20px_rgb(0_0_0/0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Voir ${article.nom}`}
      >
        <ArticleImage
          src={article.photo_url}
          alt={article.nom}
          categorie={article.categorie}
          dimmed={sold}
          className="aspect-[4/5] w-full transition-transform duration-500 group-hover:scale-[1.02]"
          iconClassName="size-9"
        />
        {article.quantite > 1 && (
          <span className="num absolute left-2.5 top-2.5 rounded-md bg-background/85 px-1.5 py-0.5 text-[11px] font-semibold backdrop-blur">
            ×{article.quantite}
          </span>
        )}
      </motion.button>

      <div className="absolute right-2 top-2">
        <StatusBadge
          article={article}
          short
          onChange={(s) => void changeStatus(article, s)}
          className="bg-background/90 backdrop-blur"
        />
      </div>

      <div className="min-w-0 px-0.5 pt-2.5">
        <p className="truncate text-sm font-medium leading-tight">{article.nom}</p>
        <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
          <span className="size-1.5 shrink-0 rounded-full" style={{ background: cat.color(article.categorie) }} />
          <span className="truncate">
            {[cat.short(article.categorie), article.taille, article.couleur].filter(Boolean).join(" · ")}
          </span>
        </p>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <p className={cn("num text-[15px] font-semibold", discounted && "text-stock")}>
            {formatMoney(sold ? article.prix_vendu_reel : article.prix_affiche)}
          </p>
          {discounted ? (
            <p className="num text-[11px] text-subtle-foreground line-through">{formatMoney(article.prix_affiche)}</p>
          ) : sold ? (
            <p className="text-[11px] text-subtle-foreground">{relativeDate(article.sold_at)}</p>
          ) : null}
        </div>
      </div>

      {!sold && article.statut !== "Retourné / Défectueux" && (
        <button
          type="button"
          onClick={() => openSell(article)}
          className="mt-2 flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border text-[13px] font-medium text-muted-foreground transition-colors hover:border-accent hover:bg-accent hover:text-accent-foreground md:h-8 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
        >
          <CircleCheck className="size-3.5" />
          Vendre
        </button>
      )}
    </motion.div>
  );
});
ArticleCard.displayName = "ArticleCard";
