import { Copy, CircleCheck, MessageCircle, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Overlay } from "@/components/ui/overlay";
import { useArticles } from "@/context/ArticlesContext";
import { useUI } from "@/context/UIContext";
import { useArticleActions } from "@/hooks/useArticleActions";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { shareArticle } from "@/lib/whatsapp";
import type { Article } from "@/types/article";
import { ArticleImage } from "./ArticleImage";
import { StatusBadge } from "./StatusBadge";

export function ArticleDetailSheet() {
  const { detailId, closeDetail } = useUI();
  const { articles } = useArticles();
  const article = detailId ? articles.find((a) => a.id === detailId) ?? null : null;

  return (
    <Overlay open={!!article} onClose={closeDetail} variant="drawer" title={article?.nom} description={article?.categorie}>
      {article && <Detail article={article} onClose={closeDetail} />}
    </Overlay>
  );
}

function Detail({ article, onClose }: { article: Article; onClose: () => void }) {
  const { openEdit, openSell, openCreate } = useUI();
  const { changeStatus, remove } = useArticleActions();
  const sold = article.statut === "Vendu";
  const unitMargin =
    article.prix_achat === null
      ? null
      : (sold ? (article.prix_vendu_reel ?? 0) : article.prix_affiche) - article.prix_achat;

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1 px-5 pb-6">
        <ArticleImage
          src={article.photo_url}
          alt={article.nom}
          categorie={article.categorie}
          className="aspect-[4/5] w-full rounded-xl border border-border md:aspect-[4/4]"
          iconClassName="size-12"
        />

        <div className="mt-4 flex items-center justify-between gap-3">
          <StatusBadge article={article} onChange={(s) => void changeStatus(article, s)} />
          <div className="text-right">
            <p className="num text-2xl font-semibold tracking-tight">
              {formatMoney(sold ? article.prix_vendu_reel : article.prix_affiche)}
            </p>
            {sold && article.prix_vendu_reel !== article.prix_affiche && (
              <p className="num text-xs text-subtle-foreground">Étiqueté {formatMoney(article.prix_affiche)}</p>
            )}
          </div>
        </div>

        <dl className="mt-5 divide-y divide-border rounded-xl border border-border text-sm">
          <Item label="Taille" value={article.taille} />
          <Item label="Couleur" value={article.couleur} />
          <Item label="Quantité" value={String(article.quantite)} num />
          <Item label="Prix d'achat" value={article.prix_achat === null ? null : formatMoney(article.prix_achat)} num />
          {unitMargin !== null && (
            <Item
              label={sold ? "Marge réalisée (unité)" : "Marge prévue (unité)"}
              value={formatMoney(unitMargin)}
              num
              className={unitMargin >= 0 ? "text-stock" : "text-defaut"}
            />
          )}
          {sold && article.quantite > 1 && (
            <Item label="Total encaissé" value={formatMoney((article.prix_vendu_reel ?? 0) * article.quantite)} num />
          )}
          <Item label="Ajouté le" value={formatDate(article.created_at, true)} />
          {article.statut === "Réservé" && <>
            <Item label="Client" value={article.reservation_nom} />
            <Item label="Téléphone" value={article.reservation_telephone} />
            <Item label="Date limite" value={article.reservation_echeance ? formatDate(`${article.reservation_echeance}T12:00:00`) : null} />
          </>}
          {sold && <Item label="Vendu le" value={formatDate(article.sold_at, true)} />}
        </dl>

        {article.statut === "Réservé" && !article.reservation_nom && !article.reservation_telephone && !article.reservation_echeance && (
          <p className="mt-3 text-xs text-muted-foreground">Touchez « Modifier » pour ajouter les coordonnées du client et une date limite.</p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Button
            variant="secondary"
            className="border-[#25D366]/40 text-[#128C4B] hover:bg-[#25D366] hover:text-white dark:text-[#4ADE80]"
            onClick={() => void shareArticle(article)}
          >
            <MessageCircle />
            WhatsApp
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              onClose();
              openCreate(article);
            }}
          >
            <Copy />
            Dupliquer
          </Button>
        </div>

        {article.notes && (
          <div className="mt-4">
            <p className="text-[13px] font-medium">Notes</p>
            <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{article.notes}</p>
          </div>
        )}
      </div>

      <div className="sticky bottom-0 flex gap-2.5 border-t border-border bg-surface px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button
          variant="secondary"
          size="icon"
          aria-label="Supprimer"
          className="size-12 shrink-0 text-defaut md:size-11"
          onClick={() => {
            onClose();
            void remove(article);
          }}
        >
          <Trash2 />
        </Button>
        <Button
          variant="secondary"
          size="lg"
          className="flex-1"
          onClick={() => {
            onClose();
            openEdit(article);
          }}
        >
          <Pencil />
          Modifier
        </Button>
        {!sold && article.statut !== "Retourné / Défectueux" && (
          <Button size="lg" className="flex-1" onClick={() => openSell(article)}>
            <CircleCheck />
            Vendre
          </Button>
        )}
      </div>
    </div>
  );
}

function Item({
  label,
  value,
  num,
  className,
}: {
  label: string;
  value: string | null;
  num?: boolean;
  className?: string;
}) {
  return (
    <div className="flex items-center justify-between px-3.5 py-2.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("font-medium", num && "num", className)}>{value ?? "—"}</dd>
    </div>
  );
}
