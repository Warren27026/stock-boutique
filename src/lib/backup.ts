import { PHOTO_BUCKET } from "@/lib/constants";
import { supabase } from "@/lib/supabase";
import type { ArticleRow, CategorieRow, Json } from "@/types/database";

type Backup = { format: "reserve-backup"; version: 1; date: string; categories: CategorieRow[]; articles: ArticleRow[]; photos: Record<string, string> };

async function loadArticles(): Promise<ArticleRow[]> {
  const rows: ArticleRow[] = [];
  for (let start = 0;; start += 500) {
    const { data, error } = await supabase.from("articles").select("*").order("id").range(start, start + 499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

async function loadCategories(): Promise<CategorieRow[]> {
  const rows: CategorieRow[] = [];
  for (let start = 0;; start += 500) {
    const { data, error } = await supabase.from("categories").select("*").order("id").range(start, start + 499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

function asDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Impossible de lire une photo."));
    reader.readAsDataURL(blob);
  });
}

export async function downloadBackup(): Promise<void> {
  const [articles, categories] = await Promise.all([loadArticles(), loadCategories()]);
  const photos: Record<string, string> = {};
  for (const url of new Set(articles.map((a) => a.photo_url).filter((url): url is string => !!url))) {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Une photo est inaccessible. La sauvegarde n’a pas été créée.");
    const blob = await response.blob();
    if (!/^image\/(jpeg|png|webp)$/.test(blob.type)) throw new Error("Une photo a un format non pris en charge.");
    photos[url] = await asDataUrl(blob);
  }
  const backup: Backup = { format: "reserve-backup", version: 1, date: new Date().toISOString(), categories, articles, photos };
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `reserve-sauvegarde-${backup.date.slice(0, 10)}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readBackup(file: File): Promise<Backup> {
  const value: unknown = JSON.parse(await file.text());
  if (!value || typeof value !== "object") throw new Error("Fichier de sauvegarde invalide.");
  const backup = value as Backup;
  if (backup.format !== "reserve-backup" || backup.version !== 1 || !Array.isArray(backup.articles) || !Array.isArray(backup.categories) || !backup.photos || typeof backup.photos !== "object") {
    throw new Error("Ce fichier n’est pas une sauvegarde Réserve compatible.");
  }
  for (const article of backup.articles) {
    if (!article || typeof article.id !== "string" || typeof article.nom !== "string" || (article.photo_url && !backup.photos[article.photo_url])) throw new Error("La sauvegarde contient un article ou une photo invalide.");
  }
  for (const photo of Object.values(backup.photos)) {
    if (typeof photo !== "string" || !/^data:image\/(jpeg|png|webp);base64,/i.test(photo)) throw new Error("La sauvegarde contient une photo invalide.");
  }
  return backup;
}

export async function restoreBackup(backup: Backup, replace: boolean): Promise<number> {
  const existing = new Set((await loadArticles()).map((a) => a.id));
  const missing = backup.articles.filter((a) => replace || !existing.has(a.id));
  const photos: Record<string, string> = {};
  for (const oldUrl of new Set(missing.map((a) => a.photo_url).filter((url): url is string => !!url))) {
    const savedPhoto = backup.photos[oldUrl];
    if (!savedPhoto) throw new Error("Une photo manque dans la sauvegarde.");
    const blob = await (await fetch(savedPhoto)).blob();
    if (blob.size > 5242880) throw new Error("Une photo dépasse 5 Mo.");
    const extension = blob.type === "image/png" ? "png" : blob.type === "image/jpeg" ? "jpg" : "webp";
    const path = `restauration/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: blob.type });
    if (error) throw error;
    photos[oldUrl] = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  }
  const articles = missing.map((a) => ({ ...a, photo_url: a.photo_url ? photos[a.photo_url] : null }));
  const { data, error } = await supabase.rpc("restaurer_sauvegarde", {
    p_categories: backup.categories as unknown as Json,
    p_articles: articles as unknown as Json,
    p_remplacer: replace,
  });
  if (error) throw error;
  return data;
}
