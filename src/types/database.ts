/** Nom d'une catégorie (table categories, modifiable par l'équipe). */
export type CategorieArticle = string;
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type CouleurCategorie = "bleu" | "framboise" | "ocre" | "sauge" | "terre" | "prune" | "ardoise" | "olive";
export type TypeTaille = "vetement" | "chaussure" | "unique" | "libre";

export type CategorieRow = {
  id: string;
  nom: string;
  couleur: CouleurCategorie;
  type_taille: TypeTaille;
  ordre: number;
  created_at: string;
};

export type StatutArticle = "En stock" | "Réservé" | "Vendu" | "Retourné / Défectueux";

export type ArticleRow = {
  id: string;
  nom: string;
  categorie: CategorieArticle;
  taille: string | null;
  couleur: string | null;
  prix_achat: number | null;
  prix_affiche: number;
  prix_vendu_reel: number | null;
  statut: StatutArticle;
  photo_url: string | null;
  quantite: number;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  sold_at: string | null;
  reserved_at: string | null;
  reservation_nom: string | null;
  reservation_telephone: string | null;
  reservation_echeance: string | null;
}

export type ArticleInsert = {
  id?: string;
  nom: string;
  categorie: CategorieArticle;
  taille?: string | null;
  couleur?: string | null;
  prix_achat?: number | null;
  prix_affiche: number;
  prix_vendu_reel?: number | null;
  statut?: StatutArticle;
  photo_url?: string | null;
  quantite?: number;
  notes?: string | null;
  created_by?: string | null;
  created_at?: string;
  sold_at?: string | null;
  reserved_at?: string | null;
  reservation_nom?: string | null;
  reservation_telephone?: string | null;
  reservation_echeance?: string | null;
}

export type ArticleUpdate = Partial<ArticleInsert>;

export type MembreRow = {
  user_id: string;
  role: "gerant" | "vendeuse";
  created_at: string;
}

export type ProfilRow = {
  user_id: string;
  email: string | null;
  telephone: string | null;
  nom: string | null;
  avatar_url: string | null;
  fournisseur: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      journal_articles: {
        Row: { id: number; article_id: string; article_nom: string; action: string; acteur_id: string | null; acteur: string | null; avant: Json; apres: Json; created_at: string };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      articles: {
        Row: ArticleRow;
        Insert: ArticleInsert;
        Update: ArticleUpdate;
        Relationships: [];
      };
      membres: {
        Row: MembreRow;
        Insert: { user_id: string; role?: "gerant" | "vendeuse"; created_at?: string };
        Update: { user_id?: string; role?: "gerant" | "vendeuse"; created_at?: string };
        Relationships: [];
      };
      categories: {
        Row: CategorieRow;
        Insert: Partial<CategorieRow> & { nom: string };
        Update: Partial<CategorieRow>;
        Relationships: [];
      };
      profils: {
        Row: ProfilRow;
        Insert: Partial<ProfilRow> & { user_id: string };
        Update: Partial<ProfilRow>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      est_membre: { Args: Record<string, never>; Returns: boolean };
      est_gerant: { Args: Record<string, never>; Returns: boolean };
      restaurer_sauvegarde: { Args: { p_categories: Json; p_articles: Json; p_remplacer?: boolean }; Returns: number };
      vendre_article: {
        Args: { p_article_id: string; p_prix_unitaire: number; p_quantite?: number };
        Returns: ArticleRow;
      };
    };
    Enums: {
      statut_article: StatutArticle;
    };
    CompositeTypes: { [_ in never]: never };
  };
}
