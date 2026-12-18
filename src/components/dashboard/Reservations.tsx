import { Clock } from "lucide-react";
import { ArticleImage } from "@/components/articles/ArticleImage";
import { useUI } from "@/context/UIContext";
import { daysSince } from "@/lib/stats";
import { cn, formatMoney } from "@/lib/utils";
import type { Article } from "@/types/article";

/** Articles réservés, du plus ancien au plus récent (à relancer ou remettre en rayon). */
export function Reservations({ items }: { items: Article[] }) {
  const { openDetail } = useUI();
  if (!items.length) {
    return <p className="py-6 text-center text-sm text-muted-foreground">Aucune réservation en cours.</p>;
  }
  return (
    <ul className="-mx-2">
      {items.slice(0, 5).map((a) => {
        const d = daysSince(a.reserved_at ?? a.created_at);
        const today = new Date();
        const localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
        const due = !!a.reservation_echeance && a.reservation_echeance <= localDate;
        return (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => openDetail(a)}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-surface-muted"
            >
              <ArticleImage src={a.photo_url} alt="" categorie={a.categorie} className="size-10 shrink-0 rounded-md" iconClassName="size-4" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{a.nom}</p>
                <p className="num text-xs text-muted-foreground">{formatMoney(a.prix_affiche)}</p>
                {a.reservation_nom && <p className="truncate text-xs text-muted-foreground">{a.reservation_nom}{a.reservation_telephone ? ` · ${a.reservation_telephone}` : ""}</p>}
                {a.reservation_echeance && <p className={cn("text-xs", due ? "text-defaut" : "text-muted-foreground")}>Date limite : {a.reservation_echeance.split("-").reverse().join("/")}</p>}
              </div>
              <span
                className={cn(
                  "num inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-xs font-medium",
                  due || d >= 7 ? "bg-defaut-bg text-defaut" : "bg-reserve-bg text-reserve",
                )}
              >
                <Clock className="size-3" />
                {due ? (a.reservation_echeance === localDate ? "Expire aujourd’hui" : "Expirée") : d === 0 ? "aujourd'hui" : `${d} j`}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
