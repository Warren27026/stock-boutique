import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useArticles } from "@/context/ArticlesContext";
import { useToast } from "@/context/ToastContext";
import { downloadBackup, readBackup, restoreBackup } from "@/lib/backup";
import { supabase } from "@/lib/supabase";
import { errorMessage, formatDate } from "@/lib/utils";
import type { Database, Json } from "@/types/database";

type Entry = Database["public"]["Tables"]["journal_articles"]["Row"];
type Backup = Awaited<ReturnType<typeof readBackup>>;

export function DataProtection() {
  const toast = useToast();
  const { refresh } = useArticles();
  const inputRef = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<Backup | null>(null);
  const [busy, setBusy] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [historyError, setHistoryError] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const loadHistory = async () => {
    const { data, error } = await supabase.from("journal_articles").select("*").order("created_at", { ascending: false }).limit(100);
    if (error) setHistoryError(error.message);
    else { setHistoryError(""); setEntries(data); }
  };
  useEffect(() => { if (showHistory) void loadHistory(); }, [showHistory]);

  const save = async () => {
    setBusy(true);
    try { await downloadBackup(); toast.success("Sauvegarde téléchargée"); }
    catch (e) { toast.error("Sauvegarde impossible", errorMessage(e)); }
    finally { setBusy(false); }
  };
  const restore = async (replace: boolean) => {
    if (!backup) return;
    if (replace && !window.confirm("Les articles déjà présents dans cette sauvegarde seront remplacés par leurs anciennes valeurs. Les autres articles seront conservés. Continuer ?")) return;
    setBusy(true);
    try {
      const count = await restoreBackup(backup, replace);
      await refresh();
      setBackup(null);
      if (showHistory) await loadHistory();
      toast.success("Restauration terminée", `${count} article(s) restauré(s).`);
    } catch (e) { toast.error("Restauration impossible", errorMessage(e)); }
    finally { setBusy(false); }
  };

  return <div className="space-y-3">
    <section className="space-y-3 rounded-xl border border-border bg-surface p-5">
      <div><h2 className="text-sm font-semibold">Sauvegarde et restauration</h2>
        <p className="mt-1 text-sm text-muted-foreground">Téléchargez les articles, catégories et photos. Le fichier contient aussi les coordonnées des clients : gardez-le en lieu sûr.</p></div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" loading={busy} onClick={() => void save()}>Télécharger une sauvegarde</Button>
        <Button variant="secondary" disabled={busy} onClick={() => inputRef.current?.click()}>Choisir une sauvegarde</Button>
        <input ref={inputRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBackup(null);
          void readBackup(file).then(setBackup).catch((err) => toast.error("Fichier invalide", errorMessage(err)));
        }} />
      </div>
      {backup && <div className="space-y-2 rounded-lg bg-surface-muted p-3 text-sm">
        <p>Sauvegarde du {formatDate(backup.date, true)} : {backup.articles.length} article(s), {backup.categories.length} catégorie(s).</p>
        <p>Ajoutez seulement les éléments manquants, ou remplacez les articles présents dans la sauvegarde par leurs anciennes valeurs. Les autres articles sont conservés. Les catégories existantes ne sont pas modifiées.</p>
        <div className="flex flex-wrap gap-2"><Button variant="accent" loading={busy} onClick={() => void restore(false)}>Restaurer les éléments manquants</Button><Button variant="secondary" disabled={busy} onClick={() => void restore(true)}>Rétablir les anciennes valeurs</Button><Button variant="secondary" disabled={busy} onClick={() => setBackup(null)}>Annuler</Button></div>
      </div>}
    </section>
    <section className="space-y-3 rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-semibold">Historique des articles</h2><p className="mt-1 text-sm text-muted-foreground">Créations, modifications et suppressions depuis l’activation du journal.</p></div>
        <Button variant="secondary" onClick={() => setShowHistory((v) => !v)}>{showHistory ? "Masquer" : "Afficher"}</Button></div>
      {showHistory && <>
        {historyError && <p className="text-sm text-defaut">Impossible de charger l’historique : {historyError}</p>}
        {!historyError && entries.length === 0 && <p className="text-sm text-muted-foreground">Aucune opération enregistrée.</p>}
        <ul className="divide-y divide-border">{entries.map((entry) => <li key={entry.id} className="py-3 text-sm">
          <p className="font-medium">{entry.article_nom} · {describe(entry)}</p>
          <p className="text-xs text-muted-foreground">{entry.acteur ?? "Utilisateur inconnu"} · {formatDate(entry.created_at, true)}</p>
        </li>)}</ul>
        <Button variant="secondary" size="sm" onClick={() => void loadHistory()}>Actualiser</Button>
      </>}
    </section>
  </div>;
}

function value(record: Json, key: string): string {
  if (!record || Array.isArray(record) || typeof record !== "object") return "—";
  const item = record[key];
  return item === null || item === undefined ? "—" : String(item);
}

function describe(entry: Entry): string {
  if (entry.action === "INSERT") return "article ajouté";
  if (entry.action === "DELETE") return "article supprimé";
  const changes: string[] = [];
  for (const [key, label] of [["quantite", "quantité"], ["statut", "statut"], ["prix_affiche", "prix affiché"], ["prix_vendu_reel", "prix de vente"]] as const) {
    if (value(entry.avant, key) !== value(entry.apres, key)) changes.push(`${label} : ${value(entry.avant, key)} → ${value(entry.apres, key)}`);
  }
  return changes.join(" · ") || "article modifié";
}
