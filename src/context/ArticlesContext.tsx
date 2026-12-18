import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { removePhoto, uploadPhoto } from "@/lib/image";
import { errorMessage, parseDecimal } from "@/lib/utils";
import type { Article, ArticleFormValues, SellPayload, StatutArticle } from "@/types/article";
import type { ArticleInsert } from "@/types/database";
import { useAuth } from "./AuthContext";

interface ArticlesState {
  articles: Article[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createArticle: (values: ArticleFormValues) => Promise<Article>;
  updateArticle: (id: string, values: ArticleFormValues) => Promise<Article>;
  setStatus: (article: Article, statut: Exclude<StatutArticle, "Vendu">) => Promise<void>;
  sellArticle: (payload: SellPayload) => Promise<Article>;
  deleteArticle: (article: Article) => Promise<void>;
  restoreArticle: (article: Article) => Promise<void>;
  cleanupPhoto: (article: Article) => Promise<void>;
}

const ArticlesContext = createContext<ArticlesState | null>(null);

function sortByCreated(list: Article[]): Article[] {
  return [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Les colonnes numeric arrivent parfois en string depuis PostgREST : on normalise. */
function normalizeRow(row: Article): Article {
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  return {
    ...row,
    prix_achat: num(row.prix_achat),
    prix_affiche: Number(row.prix_affiche),
    prix_vendu_reel: num(row.prix_vendu_reel),
    quantite: Number(row.quantite),
  };
}

function toPayload(values: ArticleFormValues, photoUrl: string | null): ArticleInsert {
  const prixAffiche = parseDecimal(values.prix_affiche);
  if (prixAffiche === null || prixAffiche < 0) throw new Error("Le prix affiché est obligatoire.");
  const quantite = Math.max(0, Math.floor(Number(values.quantite) || 0));
  if (values.statut !== "Vendu" && quantite < 1) throw new Error("La quantité doit être d'au moins 1.");
  return {
    nom: values.nom.trim(),
    categorie: values.categorie,
    taille: values.taille.trim() || null,
    couleur: values.couleur.trim() || null,
    reservation_nom: values.statut === "Réservé" ? values.reservation_nom.trim() || null : null,
    reservation_telephone: values.statut === "Réservé" ? values.reservation_telephone.trim() || null : null,
    reservation_echeance: values.statut === "Réservé" ? values.reservation_echeance || null : null,
    prix_affiche: prixAffiche,
    prix_achat: parseDecimal(values.prix_achat),
    quantite: quantite || 1,
    statut: values.statut,
    notes: values.notes.trim() || null,
    photo_url: photoUrl,
  };
}

export function ArticlesProvider({ children }: { children: ReactNode }) {
  const { user, role } = useAuth();
  const isMember = !!role;
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const upsertLocal = useCallback((row: Article) => {
    const clean = normalizeRow(row);
    setArticles((list) => {
      const i = list.findIndex((a) => a.id === clean.id);
      if (i === -1) return sortByCreated([clean, ...list]);
      const next = [...list];
      next[i] = clean;
      return next;
    });
  }, []);

  const removeLocal = useCallback((id: string) => {
    setArticles((list) => list.filter((a) => a.id !== id));
  }, []);

  const refresh = useCallback(async () => {
    setError(null);
    const { data, error: err } = await supabase
      .from("articles")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (err) setError(err.message);
    else setArticles((data ?? []).map(normalizeRow));
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!user || !isMember) {
      setArticles([]);
      setLoading(!user ? false : role === undefined);
      return;
    }
    setLoading(true);
    void refresh();

    const channel = supabase
      .channel("articles-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "articles" },
        (payload: RealtimePostgresChangesPayload<Article>) => {
          if (payload.eventType === "DELETE") {
            const id = (payload.old as Partial<Article>).id;
            if (id) removeLocal(id);
          } else {
            upsertLocal(payload.new as Article);
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, isMember, role, refresh, upsertLocal, removeLocal]);

  const photoStillUsed = useCallback(
    async (url: string, exceptId: string) => {
      const { count } = await supabase
        .from("articles")
        .select("id", { count: "exact", head: true })
        .eq("photo_url", url)
        .neq("id", exceptId);
      return (count ?? 0) > 0;
    },
    [],
  );

  const createArticle = useCallback(
    async (values: ArticleFormValues) => {
      const photoUrl = values.photo ? await uploadPhoto(values.photo) : values.photo_url;
      try {
        const { data, error: err } = await supabase
          .from("articles")
          .insert(toPayload(values, photoUrl))
          .select()
          .single();
        if (err) throw err;
        upsertLocal(data);
        return normalizeRow(data);
      } catch (e) {
        if (values.photo && photoUrl) await removePhoto(photoUrl);
        throw new Error(errorMessage(e));
      }
    },
    [upsertLocal],
  );

  const updateArticle = useCallback(
    async (id: string, values: ArticleFormValues) => {
      const previous = articles.find((a) => a.id === id);
      const photoUrl = values.photo ? await uploadPhoto(values.photo) : values.photo_url;
      const payload = toPayload(values, photoUrl);
      // On ne touche pas au prix réel d'un article déjà vendu via le formulaire
      if (values.statut === "Vendu" && previous?.statut === "Vendu") {
        payload.prix_vendu_reel = previous.prix_vendu_reel;
        payload.sold_at = previous.sold_at;
      }
      const { data, error: err } = await supabase.from("articles").update(payload).eq("id", id).select().single();
      if (err) {
        if (values.photo && photoUrl) await removePhoto(photoUrl);
        throw new Error(err.message);
      }
      upsertLocal(data);
      const oldUrl = previous?.photo_url ?? null;
      if (oldUrl && oldUrl !== photoUrl && !(await photoStillUsed(oldUrl, id))) {
        await removePhoto(oldUrl);
      }
      return normalizeRow(data);
    },
    [articles, upsertLocal, photoStillUsed],
  );

  const setStatus = useCallback(
    async (article: Article, statut: Exclude<StatutArticle, "Vendu">) => {
      const before = article;
      upsertLocal({ ...article, statut, prix_vendu_reel: null, sold_at: null });
      const { data, error: err } = await supabase
        .from("articles")
        .update({ statut })
        .eq("id", article.id)
        .select()
        .single();
      if (err) {
        upsertLocal(before);
        throw new Error(err.message);
      }
      upsertLocal(data);
    },
    [upsertLocal],
  );

  const sellArticle = useCallback(
    async ({ article, prixUnitaire, quantite }: SellPayload) => {
      const { data, error: err } = await supabase.rpc("vendre_article", {
        p_article_id: article.id,
        p_prix_unitaire: prixUnitaire,
        p_quantite: quantite,
      });
      if (err) throw new Error(err.message);
      const sold = normalizeRow(data);
      upsertLocal(sold);
      if (sold.id !== article.id) {
        upsertLocal({ ...article, quantite: article.quantite - quantite });
      }
      return sold;
    },
    [upsertLocal],
  );

  const deleteArticle = useCallback(
    async (article: Article) => {
      removeLocal(article.id);
      const { error: err } = await supabase.from("articles").delete().eq("id", article.id);
      if (err) {
        upsertLocal(article);
        throw new Error(err.message);
      }
    },
    [removeLocal, upsertLocal],
  );

  /** Annulation d'une suppression (la photo est conservée jusqu'au nettoyage). */
  const restoreArticle = useCallback(
    async (article: Article) => {
      const { created_by: _ignored, ...rest } = article;
      const { data, error: err } = await supabase.from("articles").insert(rest).select().single();
      if (err) throw new Error(err.message);
      upsertLocal(data);
    },
    [upsertLocal],
  );

  /** Supprime la photo du Storage si plus aucun article ne l'utilise. */
  const cleanupPhoto = useCallback(
    async (article: Article) => {
      if (!article.photo_url) return;
      if (await photoStillUsed(article.photo_url, article.id)) return;
      const { count } = await supabase
        .from("articles")
        .select("id", { count: "exact", head: true })
        .eq("id", article.id);
      if ((count ?? 0) === 0) await removePhoto(article.photo_url);
    },
    [photoStillUsed],
  );

  const value = useMemo<ArticlesState>(
    () => ({
      articles,
      loading,
      error,
      refresh,
      createArticle,
      updateArticle,
      setStatus,
      sellArticle,
      deleteArticle,
      restoreArticle,
      cleanupPhoto,
    }),
    [
      articles,
      loading,
      error,
      refresh,
      createArticle,
      updateArticle,
      setStatus,
      sellArticle,
      deleteArticle,
      restoreArticle,
      cleanupPhoto,
    ],
  );

  return <ArticlesContext.Provider value={value}>{children}</ArticlesContext.Provider>;
}

export function useArticles(): ArticlesState {
  const ctx = useContext(ArticlesContext);
  if (!ctx) throw new Error("useArticles doit être utilisé dans <ArticlesProvider>");
  return ctx;
}
