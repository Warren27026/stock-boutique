import { motion } from "framer-motion";
import { MessageCircle, Sparkles } from "lucide-react";
import { ArticleImage } from "@/components/articles/ArticleImage";
import { useUI } from "@/context/UIContext";
import { DORMANT_DAYS, daysSince } from "@/lib/stats";
import { formatMoney, roundMoney, CURRENCY_DECIMALS } from "@/lib/utils";
import { openWhatsApp } from "@/lib/whatsapp";
import type { Article } from "@/types/article";

const SHOP = (import.meta.env.VITE_SHOP_NAME as string | undefined) || "Réserve";

function promoMessage(a: Article): string {
  const promo = roundMoney(a.prix_affiche * 0.8, CURRENCY_DECIMALS === 0 ? 50 : 0);
  return [
    `🔥 *Offre spéciale ${SHOP}*`,
    "",
    `*${a.nom}*${a.taille ? ` · taille ${a.taille}` : ""}`,
    `~${formatMoney(a.prix_affiche)}~ → *${formatMoney(promo)}*`,
    a.photo_url ?? "",
    "",
    "Quantité limitée, répondez vite pour réserver !",
  ]
    .filter((l, i, arr) => l !== "" || arr[i - 1] !== "")
    .join("\n");
}

/** Articles en stock depuis longtemps : idées de vitrine ou de promo. */
export function Spotlight({ items }: { items: Article[] }) {
  const { openDetail } = useUI();
  if (!items.length) {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-stock-bg/60 p-4 text-sm text-stock">
        <Sparkles className="size-4 shrink-0" />
        Rien ne dort en réserve : tout tourne depuis moins de {DORMANT_DAYS} jours.
      </div>
    );
  }
  return (
    <div className="flex snap-x gap-3 overflow-x-auto pb-1 scrollbar-none">
      {items.slice(0, 10).map((a, i) => (
        <motion.div
          key={a.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.05 }}
          className="w-40 shrink-0 snap-start"
        >
          <button type="button" onClick={() => openDetail(a)} className="block w-full text-left">
            <div className="relative">
              <ArticleImage
                src={a.photo_url}
                alt={a.nom}
                categorie={a.categorie}
                className="aspect-square w-full rounded-xl border border-border"
                iconClassName="size-8"
              />
              <span className="num absolute left-2 top-2 rounded-md bg-background/90 px-1.5 py-0.5 text-[11px] font-semibold backdrop-blur">
                {daysSince(a.created_at)} j
              </span>
            </div>
            <p className="mt-2 truncate text-[13px] font-medium">{a.nom}</p>
            <p className="num text-xs text-muted-foreground">{formatMoney(a.prix_affiche)}</p>
          </button>
          <button
            type="button"
            onClick={() => openWhatsApp(promoMessage(a))}
            className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[#25D366]/40 text-xs font-medium text-[#128C4B] transition-colors hover:bg-[#25D366] hover:text-white dark:text-[#4ADE80]"
          >
            <MessageCircle className="size-3.5" />
            Promo −20 %
          </button>
        </motion.div>
      ))}
    </div>
  );
}
