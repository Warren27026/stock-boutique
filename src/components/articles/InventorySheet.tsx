import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Overlay } from "@/components/ui/overlay";
import { useArticles } from "@/context/ArticlesContext";
import { useToast } from "@/context/ToastContext";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/utils";
import type { Article } from "@/types/article";

export function InventorySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { articles } = useArticles();
  const stock = articles.filter((a) => a.statut === "En stock" || a.statut === "Réservé");
  return (
    <Overlay open={open} onClose={onClose} title="Inventaire physique" description="Comptez les articles, puis corrigez les écarts un par un." fullHeightMobile>
      {open && <div className="space-y-3 px-5 pb-6">
        <p className="text-sm text-muted-foreground">Une quantité de 0 indique que l’article est épuisé. Les ventes et les autres statuts ne sont pas modifiés.</p>
        {stock.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Aucun article à compter.</p>}
        {stock.map((article) => <InventoryRow key={article.id} article={article} />)}
      </div>}
    </Overlay>
  );
}

function InventoryRow({ article }: { article: Article }) {
  const { refresh } = useArticles();
  const toast = useToast();
  const [count, setCount] = useState("");
  const [expected, setExpected] = useState(article.quantite);
  const [saving, setSaving] = useState(false);
  const parsed = /^\d+$/.test(count) ? Number(count) : NaN;
  const valid = Number.isSafeInteger(parsed) && parsed >= 0 && parsed <= 2147483647;
  const changedElsewhere = expected !== article.quantite;

  const save = async () => {
    if (!valid || saving || changedElsewhere) return;
    setSaving(true);
    try {
      const { data, error } = await supabase.from("articles").update({ quantite: parsed }).eq("id", article.id)
        .eq("quantite", expected).eq("statut", article.statut).select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Cet article a changé entre-temps. Actualisez son comptage.");
      await refresh();
      setExpected(parsed);
      setCount("");
      toast.success("Quantité mise à jour", article.nom);
    } catch (e) {
      await refresh();
      toast.error("Correction impossible", errorMessage(e));
    } finally { setSaving(false); }
  };

  return <div className="rounded-xl border border-border p-3">
    <p className="font-medium">{article.nom}</p>
    <p className="text-xs text-muted-foreground">{[article.taille, article.couleur, article.statut].filter(Boolean).join(" · ")} · Stock enregistré : {article.quantite}</p>
    <div className="mt-3 flex items-center gap-2">
      <Input aria-label={`Quantité comptée pour ${article.nom}`} inputMode="numeric" placeholder="Quantité comptée" value={count} onChange={(e) => setCount(e.target.value)} />
      <Button variant="secondary" disabled={!valid || changedElsewhere} loading={saving} onClick={() => void save()}>Corriger</Button>
    </div>
    {changedElsewhere ? <p className="mt-2 text-xs text-defaut">La quantité a changé. <button type="button" className="underline" onClick={() => { setExpected(article.quantite); setCount(""); }}>Recommencer ce comptage</button></p>
      : valid && <p className="mt-2 text-xs text-muted-foreground">Écart : {parsed - expected > 0 ? "+" : ""}{parsed - expected}</p>}
  </div>;
}
