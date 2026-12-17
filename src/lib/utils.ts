import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Devise : franc CFA d'Afrique centrale (XAF) par défaut.
 * Mettre VITE_DEVISE=XOF pour le franc CFA d'Afrique de l'Ouest.
 */
export const CURRENCY = ((import.meta.env.VITE_DEVISE as string | undefined) || "XAF").toUpperCase();
export const CURRENCY_SYMBOL = CURRENCY === "XOF" ? "F CFA" : CURRENCY === "XAF" ? "FCFA" : CURRENCY;

const money = new Intl.NumberFormat("fr-FR", { style: "currency", currency: CURRENCY });
const moneyCompact = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: CURRENCY,
  notation: "compact",
  maximumFractionDigits: 1,
});
/** Nombre de décimales de la devise (0 pour le franc CFA). */
export const CURRENCY_DECIMALS = money.resolvedOptions().maximumFractionDigits ?? 0;

export function formatMoney(value: number | null | undefined, compact = false): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return compact ? moneyCompact.format(value) : money.format(value);
}

/** Arrondi d'un prix à l'unité de la devise (au franc près en CFA). */
export function roundMoney(n: number, step = 0): number {
  if (step > 0) return Math.round(n / step) * step;
  const f = 10 ** CURRENCY_DECIMALS;
  return Math.round(n * f) / f;
}

/** Affichage d'un nombre dans un champ de prix (sans symbole). */
export function moneyInput(n: number | null): string {
  if (n === null) return "";
  return CURRENCY_DECIMALS === 0 ? String(Math.round(n)) : String(n).replace(".", ",");
}

export function formatDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function relativeDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const j = Math.round(h / 24);
  if (j < 7) return `il y a ${j} j`;
  return formatDate(iso);
}

/** Convertit une saisie ("15 000", "12,50") en montant arrondi à l'unité de la devise. */
export function parseDecimal(input: string): number | null {
  const clean = input.replace(/[\s\u00a0\u202f]/g, "").replace(",", ".");
  if (clean === "") return null;
  const n = Number(clean);
  return Number.isFinite(n) ? roundMoney(n) : null;
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "object" && err && "message" in err) return String((err as { message: unknown }).message);
  return "Une erreur inattendue est survenue.";
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}
