import type { ArticleRow, CategorieArticle, CategorieRow, StatutArticle, TypeTaille, CouleurCategorie } from "./database";

export type Article = ArticleRow;
export type { CategorieArticle, StatutArticle, TypeTaille, CouleurCategorie };
export type Categorie = CategorieRow;

export type ViewMode = "grid" | "list";

export type SortKey = "recent" | "price-asc" | "price-desc" | "sold-recent";

export type StatusFilter = "Tous" | StatutArticle;

export interface ArticleFilters {
  search: string;
  statut: StatusFilter;
  categories: CategorieArticle[];
  tailles: string[];
  sort: SortKey;
}

export interface ArticleFormValues {
  nom: string;
  categorie: CategorieArticle;
  taille: string;
  couleur: string;
  prix_affiche: string;
  prix_achat: string;
  quantite: string;
  statut: StatutArticle;
  notes: string;
  reservation_nom: string;
  reservation_telephone: string;
  reservation_echeance: string;
  photo: File | null;
  photo_url: string | null;
}

export interface SellPayload {
  article: Article;
  prixUnitaire: number;
  quantite: number;
}
