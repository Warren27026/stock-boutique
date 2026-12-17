import type { Article } from "@/types/article";
import type { Row } from "write-excel-file/browser";
import { CURRENCY_DECIMALS, CURRENCY_SYMBOL } from "./utils";

type ColumnDef = { header: string; value: (a: Article) => string | number | Date | null; width?: number };

const STOCK_COLUMNS: ColumnDef[] = [
  { header: "Nom", value: (a) => a.nom, width: 32 },
  { header: "Catégorie", value: (a) => a.categorie, width: 18 },
  { header: "Taille", value: (a) => a.taille, width: 8 },
  { header: "Couleur", value: (a) => a.couleur, width: 14 },
  { header: "Statut", value: (a) => a.statut, width: 20 },
  { header: "Quantité", value: (a) => a.quantite, width: 10 },
  { header: `Prix d'achat (${CURRENCY_SYMBOL})`, value: (a) => a.prix_achat, width: 15 },
  { header: `Prix affiché (${CURRENCY_SYMBOL})`, value: (a) => a.prix_affiche, width: 15 },
  { header: `Valeur (${CURRENCY_SYMBOL})`, value: (a) => a.prix_affiche * a.quantite, width: 12 },
  { header: "Notes", value: (a) => a.notes, width: 40 },
  { header: "Ajouté le", value: (a) => new Date(a.created_at), width: 14 },
];

const SALES_COLUMNS: ColumnDef[] = [
  { header: "Date de vente", value: (a) => (a.sold_at ? new Date(a.sold_at) : null), width: 16 },
  { header: "Nom", value: (a) => a.nom, width: 32 },
  { header: "Catégorie", value: (a) => a.categorie, width: 18 },
  { header: "Taille", value: (a) => a.taille, width: 8 },
  { header: "Couleur", value: (a) => a.couleur, width: 14 },
  { header: "Quantité", value: (a) => a.quantite, width: 10 },
  { header: `Prix affiché (${CURRENCY_SYMBOL})`, value: (a) => a.prix_affiche, width: 15 },
  { header: `Prix vendu unitaire (${CURRENCY_SYMBOL})`, value: (a) => a.prix_vendu_reel, width: 20 },
  { header: `Total encaissé (${CURRENCY_SYMBOL})`, value: (a) => (a.prix_vendu_reel ?? 0) * a.quantite, width: 17 },
  { header: `Prix d'achat (${CURRENCY_SYMBOL})`, value: (a) => a.prix_achat, width: 15 },
  {
    header: `Marge (${CURRENCY_SYMBOL})`,
    value: (a) => (a.prix_achat === null ? null : ((a.prix_vendu_reel ?? 0) - a.prix_achat) * a.quantite),
    width: 12,
  },
];

export const stockRows = (articles: Article[]) => articles.filter((a) => a.statut !== "Vendu");
export const salesRows = (articles: Article[]) =>
  articles
    .filter((a) => a.statut === "Vendu")
    .sort((a, b) => (b.sold_at ?? "").localeCompare(a.sold_at ?? ""));

function stamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value: string | number | Date | null): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toLocaleDateString("fr-FR");
  if (typeof value === "number") return value.toFixed(CURRENCY_DECIMALS).replace(".", ",").replace(/,00$/, "");
  const s = String(value);
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(articles: Article[], columns: ColumnDef[]): string {
  const lines = [columns.map((c) => csvCell(c.header)).join(";")];
  for (const a of articles) lines.push(columns.map((c) => csvCell(c.value(a))).join(";"));
  // BOM + séparateur ";" : ouverture directe et correcte dans Excel FR
  return "\uFEFF" + lines.join("\r\n");
}

export function exportCsv(articles: Article[], kind: "stock" | "ventes"): void {
  const rows = kind === "stock" ? stockRows(articles) : salesRows(articles);
  const csv = toCsv(rows, kind === "stock" ? STOCK_COLUMNS : SALES_COLUMNS);
  download(new Blob([csv], { type: "text/csv;charset=utf-8" }), `${kind}-${stamp()}.csv`);
}

function toSheetData(articles: Article[], columns: ColumnDef[]): Row[] {
  const header: Row = columns.map((c) => ({ value: c.header, fontWeight: "bold" as const }));
  const body: Row[] = articles.map((a) =>
    columns.map((c) => {
      const v = c.value(a);
      if (v === null || v === undefined) return null;
      if (v instanceof Date) return { value: v, type: Date, format: "dd/mm/yyyy" };
      if (typeof v === "number") return { value: v, type: Number, format: CURRENCY_DECIMALS === 0 ? "#,##0" : "#,##0.00" };
      return { value: v, type: String };
    }),
  );
  return [header, ...body];
}

async function buildExcel(articles: Article[]): Promise<Blob> {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  return writeXlsxFile([
    {
      sheet: "Ventes",
      data: toSheetData(salesRows(articles), SALES_COLUMNS),
      columns: SALES_COLUMNS.map((c) => ({ width: c.width ?? 12 })),
    },
    {
      sheet: "Stock",
      data: toSheetData(stockRows(articles), STOCK_COLUMNS),
      columns: STOCK_COLUMNS.map((c) => ({ width: c.width ?? 12 })),
    },
  ]).toBlob();
}

export async function exportExcel(articles: Article[]): Promise<void> {
  download(await buildExcel(articles), `boutique-${stamp()}.xlsx`);
}

/**
 * Envoie le fichier Excel sur WhatsApp.
 * Téléphone : feuille de partage (choisir WhatsApp). Ordinateur : le fichier est téléchargé
 * et WhatsApp Web s'ouvre pour le joindre.
 * Renvoie "shared" ou "downloaded".
 */
export async function shareExcel(articles: Article[]): Promise<"shared" | "downloaded"> {
  const { shareFile, openWhatsApp } = await import("./whatsapp");
  const blob = await buildExcel(articles);
  const name = `boutique-${stamp()}.xlsx`;
  const file = new File([blob], name, {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  if (await shareFile(file, "Export ventes et stock")) return "shared";
  download(blob, name);
  openWhatsApp(`Export ventes et stock du ${new Date().toLocaleDateString("fr-FR")} (fichier ${name} en pièce jointe)`);
  return "downloaded";
}
