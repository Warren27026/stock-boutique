import type { SortKey, StatutArticle, TypeTaille } from "@/types/article";

export const STATUTS: StatutArticle[] = ["En stock", "Réservé", "Vendu", "Retourné / Défectueux"];

export const STATUS_SHORT: Record<StatutArticle, string> = {
  "En stock": "En stock",
  Réservé: "Réservé",
  Vendu: "Vendu",
  "Retourné / Défectueux": "Retour",
};

export const CLOTHING_SIZES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "TU"];
export const SHOE_SIZES = ["35", "36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46", "47"];

export function sizesForType(type: TypeTaille): string[] {
  if (type === "chaussure") return SHOE_SIZES;
  if (type === "unique") return ["TU"];
  if (type === "libre") return [];
  return CLOTHING_SIZES;
}

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "recent", label: "Plus récents" },
  { value: "price-asc", label: "Prix croissant" },
  { value: "price-desc", label: "Prix décroissant" },
  { value: "sold-recent", label: "Vendus récemment" },
];

export const PHOTO_BUCKET = "articles-photos";

/** Ordre de tri des tailles pour les filtres (vêtements puis pointures). */
export function compareSizes(a: string, b: string): number {
  const ia = CLOTHING_SIZES.indexOf(a.toUpperCase());
  const ib = CLOTHING_SIZES.indexOf(b.toUpperCase());
  const na = Number(a.replace(",", "."));
  const nb = Number(b.replace(",", "."));
  const aNum = !Number.isNaN(na);
  const bNum = !Number.isNaN(nb);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  if (aNum && bNum) return na - nb;
  if (aNum) return -1;
  if (bNum) return 1;
  return a.localeCompare(b, "fr");
}
