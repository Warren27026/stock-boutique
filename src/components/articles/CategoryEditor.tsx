import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { type CategoryInput } from "@/context/CategoriesContext";
import { PALETTE, TYPE_TAILLE_LABEL, colorVar } from "@/lib/categories";
import { cn, errorMessage } from "@/lib/utils";
import type { CouleurCategorie, TypeTaille } from "@/types/article";

/** Petit formulaire de catégorie (création ou modification). */
export function CategoryEditor({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<CategoryInput>;
  submitLabel: string;
  onSubmit: (input: CategoryInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [nom, setNom] = useState(initial?.nom ?? "");
  const [couleur, setCouleur] = useState<CouleurCategorie>(initial?.couleur ?? "terre");
  const [type, setType] = useState<TypeTaille>(initial?.type_taille ?? "vetement");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    setError(null);
    setSaving(true);
    try {
      await onSubmit({ nom, couleur, type_taille: type });
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="overflow-hidden"
    >
      <div
        className="space-y-4 rounded-xl border p-4"
        style={{ borderColor: `color-mix(in oklab, ${colorVar(couleur)} 40%, var(--border))` }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
            e.preventDefault();
            void submit();
          }
        }}
      >
        <Field label="Nom de la catégorie" htmlFor="cat-nom" error={error ?? undefined}>
          <Input
            id="cat-nom"
            autoFocus
            maxLength={40}
            placeholder="Enfants, Sacs, Bijoux, Pagnes…"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
          />
        </Field>

        <Field label="Couleur">
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((p) => (
              <button
                key={p.key}
                type="button"
                title={p.label}
                aria-label={p.label}
                aria-pressed={couleur === p.key}
                onClick={() => setCouleur(p.key)}
                className={cn(
                  "grid size-8 place-items-center rounded-full transition-transform active:scale-90",
                  couleur === p.key && "ring-2 ring-offset-2 ring-offset-surface",
                )}
                style={{ background: colorVar(p.key), ["--tw-ring-color" as string]: colorVar(p.key) }}
              >
                {couleur === p.key && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
                    <Check className="size-4 text-white" strokeWidth={3} />
                  </motion.span>
                )}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Tailles proposées">
          <Select value={type} onChange={(e) => setType(e.target.value as TypeTaille)}>
            {(Object.keys(TYPE_TAILLE_LABEL) as TypeTaille[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_TAILLE_LABEL[t]}
              </option>
            ))}
          </Select>
        </Field>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Annuler
          </Button>
          <Button variant="accent" size="sm" loading={saving} onClick={() => void submit()}>
            {submitLabel}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
