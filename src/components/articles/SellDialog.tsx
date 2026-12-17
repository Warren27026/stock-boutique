import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Burst } from "@/components/ui/burst";
import { Overlay } from "@/components/ui/overlay";
import { useArticles } from "@/context/ArticlesContext";
import { useToast } from "@/context/ToastContext";
import { useUI } from "@/context/UIContext";
import {
  CURRENCY_DECIMALS,
  CURRENCY_SYMBOL,
  cn,
  errorMessage,
  formatMoney,
  moneyInput,
  parseDecimal,
  roundMoney,
} from "@/lib/utils";
import type { Article } from "@/types/article";
import { ArticleImage } from "./ArticleImage";

export function SellDialog() {
  const { sellTarget, closeSell } = useUI();
  return (
    <Overlay open={!!sellTarget} onClose={closeSell} variant="dialog" title="Marquer comme vendu">
      {sellTarget && <SellForm key={sellTarget.id} article={sellTarget} onDone={closeSell} />}
    </Overlay>
  );
}

const DISCOUNTS = [0.1, 0.2, 0.3, 0.5];

function SellForm({ article, onDone }: { article: Article; onDone: () => void }) {
  const { sellArticle } = useArticles();
  const toast = useToast();
  const [prix, setPrix] = useState(moneyInput(article.prix_affiche));
  const [quantite, setQuantite] = useState(1);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => inputRef.current?.select(), 120);
    return () => window.clearTimeout(t);
  }, []);

  const unit = parseDecimal(prix);
  const valid = unit !== null && unit >= 0;
  const total = valid ? unit * quantite : 0;
  const remise = valid ? (article.prix_affiche - unit) * quantite : 0;
  const marge = valid && article.prix_achat !== null ? (unit - article.prix_achat) * quantite : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    try {
      await sellArticle({ article, prixUnitaire: unit, quantite });
      navigator.vibrate?.([30, 50, 30]);
      setDone(true);
      window.setTimeout(() => {
        onDone();
        toast.success(`Vendu ${formatMoney(total)}`, quantite > 1 ? `${quantite} × ${article.nom}` : article.nom);
      }, 1000);
    } catch (err) {
      toast.error("Vente non enregistrée", errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {done ? (
        <motion.div
          key="done"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center px-5 pb-10 pt-6 text-center"
        >
          <div className="relative">
          <Burst />
          <motion.div
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            className="relative grid size-14 place-items-center rounded-full bg-stock text-white dark:text-zinc-950"
          >
            <motion.span initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}>
              <Check className="size-7" strokeWidth={2.5} />
            </motion.span>
          </motion.div>
          </div>
          <p className="num mt-4 text-2xl font-semibold">{formatMoney(total)}</p>
          <p className="mt-1 text-sm text-muted-foreground">Vente enregistrée</p>
        </motion.div>
      ) : (
        <motion.form key="form" onSubmit={submit} exit={{ opacity: 0, scale: 0.98 }} className="px-5 pb-5">
          <div className="flex items-center gap-3 rounded-xl border border-border p-2.5">
            <ArticleImage
              src={article.photo_url}
              alt=""
              categorie={article.categorie}
              className="size-14 shrink-0 rounded-lg"
              iconClassName="size-5"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{article.nom}</p>
              <p className="truncate text-xs text-muted-foreground">
                {[article.taille, article.couleur].filter(Boolean).join(" · ") || article.categorie}
              </p>
              <p className="num mt-0.5 text-xs text-muted-foreground">
                Étiqueté {formatMoney(article.prix_affiche)}
                {article.quantite > 1 && ` · ${article.quantite} en stock`}
              </p>
            </div>
          </div>

          <Field label="Prix de vente final (unitaire)" htmlFor="prix-final" className="mt-5">
            <Input
              ref={inputRef}
              id="prix-final"
              inputMode="decimal"
              value={prix}
              onChange={(e) => setPrix(e.target.value)}
              className="num h-14 text-2xl font-semibold md:h-14 md:text-2xl"
              trailing={<span className="pr-2 text-base text-subtle-foreground">{CURRENCY_SYMBOL}</span>}
            />
          </Field>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <QuickButton
              active={unit === article.prix_affiche}
              onClick={() => setPrix(moneyInput(article.prix_affiche))}
            >
              Prix étiqueté
            </QuickButton>
            {DISCOUNTS.map((d) => {
              // arrondi aux 50 F en franc CFA, au centime sinon
              const v = roundMoney(article.prix_affiche * (1 - d), CURRENCY_DECIMALS === 0 ? 50 : 0);
              return (
                <QuickButton key={d} active={unit === v} onClick={() => setPrix(moneyInput(v))}>
                  −{d * 100} %
                </QuickButton>
              );
            })}
          </div>

          {article.quantite > 1 && (
            <div className="mt-5 flex items-center justify-between">
              <span className="text-[13px] font-medium">Quantité vendue</span>
              <div className="flex h-10 items-center rounded-lg border border-border">
                <button
                  type="button"
                  aria-label="Diminuer"
                  onClick={() => setQuantite((q) => Math.max(1, q - 1))}
                  className="grid h-full w-10 place-items-center text-muted-foreground hover:text-foreground"
                >
                  <Minus className="size-4" />
                </button>
                <span className="num w-8 text-center text-sm font-semibold">{quantite}</span>
                <button
                  type="button"
                  aria-label="Augmenter"
                  onClick={() => setQuantite((q) => Math.min(article.quantite, q + 1))}
                  className="grid h-full w-10 place-items-center text-muted-foreground hover:text-foreground"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            </div>
          )}

          <dl className="mt-5 space-y-1.5 rounded-xl bg-surface-muted/70 p-3.5 text-[13px]">
            <Row label="Total encaissé" value={formatMoney(total)} strong />
            {remise > 0.004 && <Row label="Remise accordée" value={`− ${formatMoney(remise)}`} />}
            {marge !== null && (
              <Row
                label="Marge"
                value={formatMoney(marge)}
                className={marge >= 0 ? "text-stock" : "text-defaut"}
              />
            )}
          </dl>

          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <Button variant="secondary" size="lg" onClick={onDone}>
              Annuler
            </Button>
            <Button type="submit" variant="success" size="lg" loading={saving} disabled={!valid}>
              Confirmer
            </Button>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

function QuickButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "num h-8 rounded-full border px-3 text-[13px] font-medium transition-colors",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function Row({ label, value, strong, className }: { label: string; value: string; strong?: boolean; className?: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("num", strong ? "text-[15px] font-semibold" : "font-medium", className)}>{value}</dd>
    </div>
  );
}
