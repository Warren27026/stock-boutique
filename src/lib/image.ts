import imageCompression from "browser-image-compression";
import { PHOTO_BUCKET } from "./constants";
import { supabase } from "./supabase";

/** Compresse une photo (souvent 4–12 Mo depuis un téléphone) en WebP ~300 Ko. */
export async function compressPhoto(file: File): Promise<File> {
  const compressed = await imageCompression(file, {
    maxSizeMB: 0.35,
    maxWidthOrHeight: 1600,
    useWebWorker: true,
    fileType: "image/webp",
    initialQuality: 0.82,
  });
  const base = file.name.replace(/\.[^.]+$/, "") || "photo";
  return new File([compressed], `${base}.webp`, { type: "image/webp" });
}

export async function uploadPhoto(file: File): Promise<string> {
  const compressed = await compressPhoto(file);
  const now = new Date();
  const path = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, compressed, {
    cacheControl: "31536000",
    contentType: "image/webp",
    upsert: false,
  });
  if (error) throw error;
  return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

export function storagePathFromUrl(url: string | null): string | null {
  if (!url) return null;
  const marker = `/object/public/${PHOTO_BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

export async function removePhoto(url: string | null): Promise<void> {
  const path = storagePathFromUrl(url);
  if (!path) return;
  await supabase.storage.from(PHOTO_BUCKET).remove([path]);
}
