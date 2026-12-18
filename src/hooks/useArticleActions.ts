import { useCallback } from "react";
import { useArticles } from "@/context/ArticlesContext";
import { useToast } from "@/context/ToastContext";
import { useUI } from "@/context/UIContext";
import { errorMessage } from "@/lib/utils";
import type { Article, StatutArticle } from "@/types/article";

/** Actions communes (statut, suppression avec annulation) partagées par cartes, lignes et détail. */
export function useArticleActions() {
  const { setStatus, deleteArticle, restoreArticle, cleanupPhoto } = useArticles();
  const { openSell } = useUI();
  const toast = useToast();

  const changeStatus = useCallback(
    async (article: Article, statut: StatutArticle) => {
      if (statut === article.statut) return;
      if (statut === "Vendu") {
        openSell(article);
        return;
      }
      try {
        await setStatus(article, statut);
        toast.success(
          article.statut === "Vendu" ? "Vente annulée" : `Statut : ${statut}`,
          article.statut === "Vendu" ? `${article.nom} est repassé en « ${statut} ».` : statut === "Réservé" ? "Ouvrez Modifier pour ajouter le client et la date limite." : article.nom,
        );
      } catch (e) {
        toast.error("Impossible de changer le statut", errorMessage(e));
      }
    },
    [setStatus, openSell, toast],
  );

  const remove = useCallback(
    async (article: Article) => {
      try {
        await deleteArticle(article);
        let restored = false;
        toast.toast({
          tone: "info",
          title: "Article supprimé",
          description: article.nom,
          action: {
            label: "Annuler",
            onClick: () => {
              restored = true;
              restoreArticle(article).catch((e) => toast.error("Restauration impossible", errorMessage(e)));
            },
          },
        });
        window.setTimeout(() => {
          if (!restored) void cleanupPhoto(article);
        }, 6000);
      } catch (e) {
        toast.error("Suppression impossible", errorMessage(e));
      }
    },
    [deleteArticle, restoreArticle, cleanupPhoto, toast],
  );

  return { changeStatus, remove };
}
