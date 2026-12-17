import { useMemo } from "react";
import { normalize } from "@/lib/utils";
import type { Article, ArticleFilters } from "@/types/article";

export function useFilteredArticles(articles: Article[], filters: ArticleFilters): Article[] {
  return useMemo(() => {
    const terms = normalize(filters.search.trim()).split(/\s+/).filter(Boolean);
    const out = articles.filter((a) => {
      if (filters.statut !== "Tous" && a.statut !== filters.statut) return false;
      if (filters.categories.length && !filters.categories.includes(a.categorie)) return false;
      if (filters.tailles.length && !filters.tailles.includes((a.taille ?? "").toUpperCase())) return false;
      if (terms.length) {
        const hay = normalize(
          [a.nom, a.taille, a.couleur, a.categorie, a.notes].filter(Boolean).join(" "),
        );
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });

    switch (filters.sort) {
      case "price-asc":
        return out.sort((a, b) => a.prix_affiche - b.prix_affiche);
      case "price-desc":
        return out.sort((a, b) => b.prix_affiche - a.prix_affiche);
      case "sold-recent":
        return out.sort((a, b) => {
          if (a.sold_at && b.sold_at) return b.sold_at.localeCompare(a.sold_at);
          if (a.sold_at) return -1;
          if (b.sold_at) return 1;
          return b.created_at.localeCompare(a.created_at);
        });
      default:
        return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
  }, [articles, filters]);
}
