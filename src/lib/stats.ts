import type { Article } from "@/types/article";

export type Period = "7j" | "30j" | "12s" | "12m";

export const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: "7j", label: "7 jours" },
  { value: "30j", label: "30 jours" },
  { value: "12s", label: "12 semaines" },
  { value: "12m", label: "12 mois" },
];

export interface ShopStats {
  caReel: number;
  valeurStock: number;
  benefice: number;
  ventesSansPrixAchat: number;
  unitesEnStock: number;
  unitesVendues: number;
  unitesReservees: number;
  unitesDefaut: number;
  panierMoyen: number;
  remiseMoyenne: number;
}

export function revenueOf(a: Article): number {
  return (a.prix_vendu_reel ?? 0) * a.quantite;
}

export function inPeriod(iso: string | null, period: Period): boolean {
  if (!iso) return false;
  return new Date(iso).getTime() >= periodStart(period).getTime();
}

export function periodStart(period: Period): Date {
  const d = startOfDay(new Date());
  switch (period) {
    case "7j":
      d.setDate(d.getDate() - 6);
      return d;
    case "30j":
      d.setDate(d.getDate() - 29);
      return d;
    case "12s": {
      const monday = startOfWeek(d);
      monday.setDate(monday.getDate() - 7 * 11);
      return monday;
    }
    case "12m":
      return new Date(d.getFullYear(), d.getMonth() - 11, 1);
  }
}

export function computeStats(articles: Article[], period: Period | null): ShopStats {
  let caReel = 0;
  let valeurStock = 0;
  let benefice = 0;
  let ventesSansPrixAchat = 0;
  let unitesEnStock = 0;
  let unitesVendues = 0;
  let unitesReservees = 0;
  let unitesDefaut = 0;
  let lignesVendues = 0;
  let remiseTotale = 0;
  let prixAfficheVendu = 0;

  for (const a of articles) {
    switch (a.statut) {
      case "En stock":
        valeurStock += a.prix_affiche * a.quantite;
        unitesEnStock += a.quantite;
        break;
      case "Réservé":
        unitesReservees += a.quantite;
        break;
      case "Retourné / Défectueux":
        unitesDefaut += a.quantite;
        break;
      case "Vendu": {
        if (period && !inPeriod(a.sold_at, period)) break;
        const reel = a.prix_vendu_reel ?? 0;
        caReel += reel * a.quantite;
        unitesVendues += a.quantite;
        lignesVendues += 1;
        prixAfficheVendu += a.prix_affiche * a.quantite;
        remiseTotale += (a.prix_affiche - reel) * a.quantite;
        if (a.prix_achat === null) ventesSansPrixAchat += 1;
        else benefice += (reel - a.prix_achat) * a.quantite;
        break;
      }
    }
  }

  return {
    caReel,
    valeurStock,
    benefice,
    ventesSansPrixAchat,
    unitesEnStock,
    unitesVendues,
    unitesReservees,
    unitesDefaut,
    panierMoyen: lignesVendues ? caReel / lignesVendues : 0,
    remiseMoyenne: prixAfficheVendu ? Math.max(0, remiseTotale / prixAfficheVendu) : 0,
  };
}

export interface SalesPoint {
  key: string;
  label: string;
  ca: number;
  unites: number;
}

export function salesSeries(articles: Article[], period: Period): SalesPoint[] {
  const buckets: SalesPoint[] = [];
  const index = new Map<string, SalesPoint>();
  const start = periodStart(period);
  const today = startOfDay(new Date());

  const push = (key: string, label: string) => {
    const p = { key, label, ca: 0, unites: 0 };
    buckets.push(p);
    index.set(key, p);
  };

  if (period === "7j" || period === "30j") {
    for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
      const label =
        period === "7j"
          ? d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")
          : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(".", "");
      push(dayKey(d), label);
    }
  } else if (period === "12s") {
    for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 7)) {
      push(dayKey(d), `${d.getDate()}/${d.getMonth() + 1}`);
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      push(monthKey(d), d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""));
    }
  }

  for (const a of articles) {
    if (a.statut !== "Vendu" || !a.sold_at) continue;
    const sold = new Date(a.sold_at);
    if (sold < start) continue;
    const key =
      period === "12m" ? monthKey(sold) : period === "12s" ? dayKey(startOfWeek(sold)) : dayKey(sold);
    const p = index.get(key);
    if (!p) continue;
    p.ca += revenueOf(a);
    p.unites += a.quantite;
  }
  return buckets;
}

export interface CategoryShare {
  nom: string;
  ca: number;
  unites: number;
  part: number;
}

/** CA par catégorie sur la période, du plus fort au plus faible. */
export function categoryBreakdown(articles: Article[], period: Period): CategoryShare[] {
  const acc = new Map<string, { ca: number; unites: number }>();
  let total = 0;
  for (const a of articles) {
    if (a.statut !== "Vendu" || !inPeriod(a.sold_at, period)) continue;
    const r = acc.get(a.categorie) ?? { ca: 0, unites: 0 };
    const ca = revenueOf(a);
    r.ca += ca;
    r.unites += a.quantite;
    total += ca;
    acc.set(a.categorie, r);
  }
  return [...acc.entries()]
    .map(([nom, v]) => ({ nom, ca: v.ca, unites: v.unites, part: total ? v.ca / total : 0 }))
    .sort((a, b) => b.ca - a.ca);
}

function startOfDay(d: Date): Date {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

function startOfWeek(d: Date): Date {
  const c = startOfDay(d);
  const day = (c.getDay() + 6) % 7; // lundi = 0
  c.setDate(c.getDate() - day);
  return c;
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}`;
}

/* ------------------------------------------------------------------ */
/* Accueil : aujourd'hui, records, meilleures ventes, articles dormants */
/* ------------------------------------------------------------------ */

function dayStart(offsetDays = 0): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d;
}

export interface DaySummary {
  ca: number;
  ventes: number;
  unites: number;
  caHier: number;
  ajoutes: number;
}

export function todaySummary(articles: Article[]): DaySummary {
  const today = dayStart(0).getTime();
  const yesterday = dayStart(-1).getTime();
  let ca = 0;
  let ventes = 0;
  let unites = 0;
  let caHier = 0;
  let ajoutes = 0;
  for (const a of articles) {
    if (new Date(a.created_at).getTime() >= today && a.statut !== "Vendu") ajoutes += 1;
    if (a.statut !== "Vendu" || !a.sold_at) continue;
    const t = new Date(a.sold_at).getTime();
    if (t >= today) {
      ca += revenueOf(a);
      ventes += 1;
      unites += a.quantite;
    } else if (t >= yesterday) {
      caHier += revenueOf(a);
    }
  }
  return { ca, ventes, unites, caHier, ajoutes };
}

export function monthRevenue(articles: Article[]): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  return articles.reduce(
    (s, a) => (a.statut === "Vendu" && a.sold_at && new Date(a.sold_at).getTime() >= start ? s + revenueOf(a) : s),
    0,
  );
}

/** Meilleure journée de tous les temps (hors aujourd'hui). */
export function bestDay(articles: Article[]): { date: Date; ca: number } | null {
  const byDay = new Map<string, { date: Date; ca: number }>();
  const today = dayStart(0).getTime();
  for (const a of articles) {
    if (a.statut !== "Vendu" || !a.sold_at) continue;
    const d = new Date(a.sold_at);
    if (d.getTime() >= today) continue;
    const key = d.toDateString();
    const cur = byDay.get(key) ?? { date: new Date(d.getFullYear(), d.getMonth(), d.getDate()), ca: 0 };
    cur.ca += revenueOf(a);
    byDay.set(key, cur);
  }
  let best: { date: Date; ca: number } | null = null;
  for (const v of byDay.values()) if (!best || v.ca > best.ca) best = v;
  return best;
}

export interface TopItem {
  nom: string;
  categorie: string;
  unites: number;
  ca: number;
  photo_url: string | null;
}

/** Articles les plus vendus sur la période (regroupés par nom). */
export function topSellers(articles: Article[], period: Period, limit = 5): TopItem[] {
  const map = new Map<string, TopItem>();
  for (const a of articles) {
    if (a.statut !== "Vendu" || !inPeriod(a.sold_at, period)) continue;
    const key = a.nom.trim().toLowerCase();
    const cur = map.get(key) ?? { nom: a.nom, categorie: a.categorie, unites: 0, ca: 0, photo_url: a.photo_url };
    cur.unites += a.quantite;
    cur.ca += revenueOf(a);
    cur.photo_url ??= a.photo_url;
    map.set(key, cur);
  }
  return [...map.values()].sort((a, b) => b.unites - a.unites || b.ca - a.ca).slice(0, limit);
}

export const DORMANT_DAYS = 45;

/** Articles en stock depuis longtemps : candidats à une promo ou à la vitrine. */
export function dormantItems(articles: Article[], days = DORMANT_DAYS): Article[] {
  const limit = Date.now() - days * 86400000;
  return articles
    .filter((a) => a.statut === "En stock" && new Date(a.created_at).getTime() < limit)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}
