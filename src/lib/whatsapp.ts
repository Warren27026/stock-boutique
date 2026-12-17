import type { Article } from "@/types/article";
import { computeStats, todaySummary, type Period, PERIOD_OPTIONS, topSellers } from "./stats";
import { formatMoney } from "./utils";

const SHOP = (import.meta.env.VITE_SHOP_NAME as string | undefined) || "Réserve";

/** Ouvre WhatsApp (application sur téléphone, WhatsApp Web sur ordinateur) avec un message prérempli. */
export function openWhatsApp(text: string, phone?: string): void {
  const num = phone ? phone.replace(/[^\d]/g, "") : "";
  const url = `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank", "noopener");
}

/**
 * Partage un fichier (Excel, photo…) via la feuille de partage du téléphone, où WhatsApp apparaît.
 * Renvoie false si le navigateur ne sait pas partager de fichier (ordinateur le plus souvent).
 */
export async function shareFile(file: File, text?: string): Promise<boolean> {
  const data: ShareData = { files: [file], text, title: file.name };
  if (typeof navigator === "undefined" || !navigator.canShare?.(data)) return false;
  try {
    await navigator.share(data);
  } catch (e) {
    if ((e as DOMException).name !== "AbortError") throw e;
  }
  return true;
}

export function articleMessage(a: Article): string {
  const lines = [
    `*${a.nom}*`,
    [a.categorie, a.taille && `Taille ${a.taille}`, a.couleur].filter(Boolean).join(" · "),
    `Prix : *${formatMoney(a.prix_affiche)}*`,
  ];
  if (a.quantite > 1) lines.push(`${a.quantite} pièces disponibles`);
  if (a.notes) lines.push(a.notes);
  if (a.photo_url) lines.push("", a.photo_url);
  lines.push("", `Disponible chez ${SHOP}. Répondez pour le réserver !`);
  return lines.join("\n");
}

/** Partage d'un article à un client : avec la photo quand le téléphone le permet. */
export async function shareArticle(a: Article): Promise<void> {
  const text = articleMessage(a);
  if (a.photo_url && typeof navigator !== "undefined" && "canShare" in navigator) {
    try {
      const res = await fetch(a.photo_url);
      const blob = await res.blob();
      const ext = blob.type.split("/")[1] ?? "jpg";
      const file = new File([blob], `${a.nom.replace(/[^\p{L}\d]+/gu, "-")}.${ext}`, { type: blob.type });
      if (await shareFile(file, text.replace(`\n\n${a.photo_url}`, ""))) return;
    } catch {
      /* repli sur le texte seul */
    }
  }
  openWhatsApp(text);
}

export function catalogueMessage(articles: Article[], titre = "Nouveautés disponibles"): string {
  const list = articles.filter((a) => a.statut === "En stock").slice(0, 40);
  const lines = [`*${SHOP} · ${titre}*`, ""];
  for (const a of list) {
    lines.push(`• ${a.nom}${a.taille ? ` (${a.taille})` : ""} : ${formatMoney(a.prix_affiche)}`);
  }
  if (articles.length > list.length) lines.push(`… et d'autres articles en boutique`);
  lines.push("", "Écrivez-nous pour réserver.");
  return lines.join("\n");
}

export function reportMessage(articles: Article[], period: Period): string {
  const s = computeStats(articles, period);
  const today = todaySummary(articles);
  const label = PERIOD_OPTIONS.find((p) => p.value === period)?.label ?? "";
  const top = topSellers(articles, period, 3);
  const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const lines = [
    `📊 *${SHOP} · Point du ${date}*`,
    "",
    `*Aujourd'hui* : ${formatMoney(today.ca)} (${today.ventes} vente${today.ventes > 1 ? "s" : ""})`,
    "",
    `*Sur ${label}*`,
    `💰 Chiffre d'affaires : ${formatMoney(s.caReel)}`,
    `📈 Bénéfice estimé : ${formatMoney(s.benefice)}`,
    `🛍️ Articles vendus : ${s.unitesVendues}`,
    `🧾 Panier moyen : ${formatMoney(s.panierMoyen)}`,
    "",
    `*Stock*`,
    `📦 ${s.unitesEnStock} articles en stock (${formatMoney(s.valeurStock)})`,
    `⏳ ${s.unitesReservees} réservé${s.unitesReservees > 1 ? "s" : ""}`,
  ];
  if (top.length) {
    lines.push("", "*Meilleures ventes*");
    top.forEach((t, i) => lines.push(`${["🥇", "🥈", "🥉"][i]} ${t.nom} (${t.unites})`));
  }
  return lines.join("\n");
}
