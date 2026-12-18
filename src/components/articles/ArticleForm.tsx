import { useEffect, useMemo, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { AnimatePresence } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Overlay } from "@/components/ui/overlay";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Kbd } from "@/components/ui/kbd";
import { useArticles } from "@/context/ArticlesContext";
import { useToast } from "@/context/ToastContext";
import { useUI } from "@/context/UIContext";
import { useIsDesktop } from "@/hooks/useMediaQuery";
import { STATUTS } from "@/lib/constants";
import { useCategories } from "@/context/CategoriesContext";
import { CURRENCY_SYMBOL, cn, errorMessage, formatMoney, moneyInput, parseDecimal } from "@/lib/utils";
import type { Article, ArticleFormValues } from "@/types/article";
import { CategoryEditor } from "./CategoryEditor";
import { PhotoInput } from "./PhotoInput";

const QUICK_COLORS: { name: string; hex: string }[] = [
  { name: "Noir", hex: "#111111" },
  { name: "Blanc", hex: "#F5F5F4" },
  { name: "Gris", hex: "#9CA3AF" },
  { name: "Beige", hex: "#D6C7AE" },
  { name: "Marron", hex: "#7C4A2D" },
  { name: "Bleu marine", hex: "#1E2A4A" },
  { name: "Bleu", hex: "#3B6FB6" },
  { name: "Vert", hex: "#3F6B4A" },
  { name: "Rouge", hex: "#B42318" },
  { name: "Rose", hex: "#E8A0B4" },
];

function initialValues(article: Article | null, defaultCategory: string): ArticleFormValues {
  if (!article) {
    return {
      nom: "",
      categorie: defaultCategory,
      taille: "",
      couleur: "",
      prix_affiche: "",
      prix_achat: "",
      quantite: "1",
      statut: "En stock",
      notes: "",
      reservation_nom: "",
      reservation_telephone: "",
      reservation_echeance: "",
      photo: null,
      photo_url: null,
    };
  }
  const dec = moneyInput;
  return {
    nom: article.nom,
    categorie: article.categorie,
    taille: article.taille ?? "",
    couleur: article.couleur ?? "",
    prix_affiche: dec(article.prix_affiche),
    prix_achat: dec(article.prix_achat),
    quantite: String(article.quantite),
    statut: article.statut,
    notes: article.notes ?? "",
    reservation_nom: article.reservation_nom ?? "",
    reservation_telephone: article.reservation_telephone ?? "",
    reservation_echeance: article.reservation_echeance ?? "",
    photo: null,
    photo_url: article.photo_url,
  };
}

export function ArticleFormSheet() {
  const { editor, closeEditor } = useUI();
  const article = editor.open ? editor.article : null;
  const template = editor.open ? editor.template : undefined;
  return (
    <Overlay
      open={editor.open}
      onClose={closeEditor}
      variant="drawer"
      fullHeightMobile
      title={article ? "Modifier l'article" : template ? "Dupliquer l'article" : "Nouvel article"}
      description={
        article ? article.nom : template ? "Changez la taille ou la couleur, le reste est déjà rempli." : "Photo, prix et taille suffisent pour commencer."
      }
    >
      {editor.open && (
        <ArticleForm key={article?.id ?? template?.id ?? "new"} article={article} template={template} onDone={closeEditor} />
      )}
    </Overlay>
  );
}

function ArticleForm({ article, template, onDone }: { article: Article | null; template?: Article; onDone: () => void }) {
  const { createArticle, updateArticle } = useArticles();
  const toast = useToast();
  const isDesktop = useIsDesktop();
  const cat = useCategories();
  const [values, setValues] = useState<ArticleFormValues>(() => {
    if (template) {
      // copie d'un article existant : même photo et mêmes infos, en stock, quantité 1
      return { ...initialValues(template, ""), statut: "En stock", quantite: "1", taille: "", reservation_nom: "", reservation_telephone: "", reservation_echeance: "" };
    }
    return initialValues(article, cat.categories[0]?.nom ?? "");
  });
  const [creatingCat, setCreatingCat] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof ArticleFormValues, string>>>({});
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof ArticleFormValues>(key: K, value: ArticleFormValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const sizes = cat.sizes(values.categorie);
  const prixAffiche = parseDecimal(values.prix_affiche);
  const prixAchat = parseDecimal(values.prix_achat);
  const marge = prixAffiche !== null && prixAchat !== null ? prixAffiche - prixAchat : null;
  const margePct = marge !== null && prixAffiche ? marge / prixAffiche : null;

  const statusOptions = useMemo(
    () => (article?.statut === "Vendu" ? STATUTS : STATUTS.filter((s) => s !== "Vendu")),
    [article],
  );

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!values.nom.trim()) next.nom = "Donnez un nom à l'article.";
    if (!values.categorie) next.categorie = "Choisissez une catégorie.";
    if (prixAffiche === null) next.prix_affiche = "Prix requis.";
    else if (prixAffiche < 0) next.prix_affiche = "Prix invalide.";
    if (values.prix_achat.trim() && (prixAchat === null || prixAchat < 0)) next.prix_achat = "Prix invalide.";
    const q = Number(values.quantite);
    if (!Number.isInteger(q) || q < 1) next.quantite = "Au moins 1.";
    setErrors(next);
    const first = ["nom", "categorie", "prix_affiche", "prix_achat", "quantite"].find((key) => next[key as keyof ArticleFormValues]);
    if (first) {
      window.setTimeout(() => {
        const element = document.getElementById(`article-${first}`);
        element?.scrollIntoView({ behavior: "smooth", block: "center" });
        element?.focus({ preventScroll: true });
      }, 0);
    }
    return Object.keys(next).length === 0;
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (saving || !validate()) return;
    setSaving(true);
    try {
      if (article) {
        await updateArticle(article.id, values);
        toast.success("Article mis à jour", values.nom.trim());
      } else {
        await createArticle(values);
        toast.success("Article ajouté au stock", values.nom.trim());
      }
      onDone();
    } catch (err) {
      toast.error("Enregistrement impossible", errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        void submit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <form onSubmit={submit} className="flex min-h-full flex-col" noValidate>
      <div className="flex-1 space-y-5 px-5 pb-6">
        <p className="text-xs text-muted-foreground">Les champs marqués d’un * sont obligatoires.</p>
        <PhotoInput
          file={values.photo}
          url={values.photo_url}
          onChange={({ file, url }) => setValues((v) => ({ ...v, photo: file, photo_url: url }))}
        />

        <Field label="Nom *" htmlFor="article-nom" error={errors.nom}>
          <Input
            id="article-nom"
            required
            aria-invalid={!!errors.nom}
            data-autofocus={isDesktop ? "" : undefined}
            placeholder="Veste en jean oversize"
            value={values.nom}
            onChange={(e) => set("nom", e.target.value)}
            autoComplete="off"
            enterKeyHint="next"
          />
        </Field>

        <Field label="Catégorie *" error={errors.categorie}>
          <div id="article-categorie" tabIndex={-1} className="-mx-5 flex gap-2 overflow-x-auto px-5 scrollbar-none md:mx-0 md:flex-wrap md:px-0">
            {cat.categories.map((c) => (
              <Chip
                key={c.id}
                dot={cat.color(c.nom)}
                active={values.categorie === c.nom}
                onClick={() => {
                  set("categorie", c.nom);
                  const nextSizes = cat.sizes(c.nom);
                  if (values.taille && nextSizes.length && !nextSizes.includes(values.taille.toUpperCase())) {
                    set("taille", "");
                  }
                }}
              >
                {c.nom}
              </Chip>
            ))}
            {!creatingCat && (
              <Chip
                onClick={() => setCreatingCat(true)}
                className="border-dashed text-accent hover:border-accent hover:text-accent"
              >
                <Plus className="size-3.5" />
                Nouvelle
              </Chip>
            )}
          </div>
          <AnimatePresence>
            {creatingCat && (
              <CategoryEditor
                submitLabel="Créer"
                onCancel={() => setCreatingCat(false)}
                onSubmit={async (input) => {
                  const created = await cat.createCategory(input);
                  set("categorie", created.nom);
                  setCreatingCat(false);
                  toast.success("Catégorie créée", created.nom);
                }}
              />
            )}
          </AnimatePresence>
        </Field>

        <Field label={cat.typeOf(values.categorie) === "chaussure" ? "Pointure" : "Taille"} hint={sizes.length ? "ou saisie libre" : undefined}>
          <div className="flex flex-wrap gap-1.5">
            {sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => set("taille", values.taille === s ? "" : s)}
                className={cn(
                  "num h-9 min-w-10 rounded-lg border px-2.5 text-[13px] font-medium transition-colors",
                  values.taille.toUpperCase() === s
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-surface hover:border-border-strong",
                )}
              >
                {s}
              </button>
            ))}
            <Input
              aria-label="Taille libre"
              placeholder={sizes.length ? "Autre" : "Ex. 6 ans, 90x200, 1 m…"}
              value={sizes.includes(values.taille.toUpperCase()) ? "" : values.taille}
              onChange={(e) => set("taille", e.target.value)}
              className={cn("h-9 md:h-9", sizes.length ? "w-24" : "w-56")}
            />
          </div>
        </Field>

        <Field label="Couleur">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_COLORS.map((c) => {
                const active = values.couleur.toLowerCase() === c.name.toLowerCase();
                return (
                  <button
                    key={c.name}
                    type="button"
                    title={c.name}
                    aria-label={c.name}
                    aria-pressed={active}
                    onClick={() => set("couleur", active ? "" : c.name)}
                    className={cn(
                      "grid size-8 place-items-center rounded-full border transition-transform active:scale-90",
                      active ? "border-foreground ring-2 ring-foreground/15" : "border-border",
                    )}
                  >
                    <span className="size-5 rounded-full border border-black/10" style={{ background: c.hex }} />
                  </button>
                );
              })}
            </div>
            <Input placeholder="Écru, kaki, motif fleuri…" value={values.couleur} onChange={(e) => set("couleur", e.target.value)} />
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Prix affiché *" htmlFor="article-prix_affiche" error={errors.prix_affiche}>
            <Input
              id="article-prix_affiche"
              required
              aria-invalid={!!errors.prix_affiche}
              inputMode="decimal"
              placeholder="0"
              value={values.prix_affiche}
              onChange={(e) => set("prix_affiche", e.target.value)}
              className="num"
              trailing={<span className="pr-1 text-xs text-subtle-foreground">{CURRENCY_SYMBOL}</span>}
            />
          </Field>
          <Field label="Prix d'achat" htmlFor="article-prix_achat" hint="optionnel" error={errors.prix_achat}>
            <Input
              id="article-prix_achat"
              aria-invalid={!!errors.prix_achat}
              inputMode="decimal"
              placeholder="0"
              value={values.prix_achat}
              onChange={(e) => set("prix_achat", e.target.value)}
              className="num"
              trailing={<span className="pr-1 text-xs text-subtle-foreground">{CURRENCY_SYMBOL}</span>}
            />
          </Field>
        </div>

        {marge !== null && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className={cn("-mt-2 text-[13px]", marge >= 0 ? "text-stock" : "text-defaut")}
          >
            Marge prévue : <span className="num font-medium">{formatMoney(marge)}</span>
            {margePct !== null && <span className="num"> ({Math.round(margePct * 100)} %)</span>}
          </motion.p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Quantité *" htmlFor="article-quantite" error={errors.quantite}>
            <div className="flex h-11 items-center rounded-lg border border-border bg-surface md:h-10">
              <button
                type="button"
                aria-label="Diminuer"
                onClick={() => set("quantite", String(Math.max(1, (Number(values.quantite) || 1) - 1)))}
                className="grid h-full w-11 place-items-center text-muted-foreground hover:text-foreground"
              >
                <Minus className="size-4" />
              </button>
              <input
                id="article-quantite"
                required
                aria-invalid={!!errors.quantite}
                inputMode="numeric"
                aria-label="Quantité"
                value={values.quantite}
                onChange={(e) => set("quantite", e.target.value.replace(/\D/g, ""))}
                className="num h-full min-w-0 flex-1 bg-transparent text-center text-[15px] font-medium focus:outline-none md:text-sm"
              />
              <button
                type="button"
                aria-label="Augmenter"
                onClick={() => set("quantite", String((Number(values.quantite) || 0) + 1))}
                className="grid h-full w-11 place-items-center text-muted-foreground hover:text-foreground"
              >
                <Plus className="size-4" />
              </button>
            </div>
          </Field>
          <Field label="Statut">
            <Select
              value={values.statut}
              onChange={(e) => set("statut", e.target.value as ArticleFormValues["statut"])}
              disabled={article?.statut === "Vendu"}
            >
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {values.statut === "Réservé" && (
          <div className="space-y-3 rounded-xl border border-border p-4">
            <p className="text-sm font-semibold">Informations de réservation</p>
            <Field label="Nom du client" htmlFor="reservation-nom">
              <Input id="reservation-nom" value={values.reservation_nom} onChange={(e) => set("reservation_nom", e.target.value)} />
            </Field>
            <Field label="Téléphone" htmlFor="reservation-telephone">
              <Input id="reservation-telephone" type="tel" value={values.reservation_telephone} onChange={(e) => set("reservation_telephone", e.target.value)} />
            </Field>
            <Field label="Date limite" htmlFor="reservation-echeance">
              <Input id="reservation-echeance" type="date" value={values.reservation_echeance} onChange={(e) => set("reservation_echeance", e.target.value)} />
            </Field>
          </div>
        )}

        <Field label="Notes" hint="matière, état, emplacement">
          <Textarea
            placeholder="100 % coton, très bon état. Portant B, réserve."
            value={values.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </Field>
      </div>

      <div className="sticky bottom-0 flex items-center gap-3 border-t border-border bg-surface px-5 pt-3 pb-3 md:pb-[calc(5rem+env(safe-area-inset-bottom))]">
        <span className="hidden flex-1 items-center gap-1 text-xs text-subtle-foreground md:flex">
          <Kbd>Ctrl</Kbd>
          <Kbd>↵</Kbd>
          pour enregistrer
        </span>
        <Button variant="secondary" size="lg" onClick={onDone} className="flex-1 md:flex-none">
          Annuler
        </Button>
        <Button type="submit" size="lg" loading={saving} className="flex-[2] md:flex-none">
          {saving ? (values.photo ? "Envoi de la photo…" : "Enregistrement…") : article ? "Enregistrer" : "Ajouter au stock"}
        </Button>
      </div>
    </form>
  );
}
