import type { CouleurCategorie, TypeTaille } from "@/types/article";

/** Palette des catégories : chaque clé a sa teinte claire et sombre (variables CSS dans index.css). */
export const PALETTE: { key: CouleurCategorie; label: string }[] = [
  { key: "bleu", label: "Bleu" },
  { key: "framboise", label: "Framboise" },
  { key: "ocre", label: "Ocre" },
  { key: "sauge", label: "Sauge" },
  { key: "terre", label: "Terre cuite" },
  { key: "prune", label: "Prune" },
  { key: "ardoise", label: "Ardoise" },
  { key: "olive", label: "Olive" },
];

export function colorVar(key: CouleurCategorie | string | undefined): string {
  return `var(--cat-${key ?? "ardoise"})`;
}

export function tint(color: string, amount = 12): string {
  return `color-mix(in oklab, ${color} ${amount}%, var(--surface))`;
}

export const TYPE_TAILLE_LABEL: Record<TypeTaille, string> = {
  vetement: "Tailles vêtement (XS à 3XL)",
  chaussure: "Pointures (35 à 47)",
  unique: "Taille unique",
  libre: "Saisie libre",
};

/** Libellés courts pour les catégories d'origine ; les autres gardent leur nom. */
const SHORT: Record<string, string> = {
  "Vêtement Homme": "Homme",
  "Vêtement Femme": "Femme",
  "Chaussures Homme": "Chaussures H",
  "Chaussures Femme": "Chaussures F",
};

export function shortName(nom: string): string {
  return SHORT[nom] ?? nom;
}

/** Couleur de repli stable pour une catégorie inconnue (nom → clé de palette). */
export function fallbackColor(nom: string): CouleurCategorie {
  const sum = [...nom].reduce((s, c) => s + c.charCodeAt(0), 0);
  return PALETTE[sum % PALETTE.length]!.key;
}
