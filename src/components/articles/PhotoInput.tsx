import { useEffect, useRef, useState, type DragEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, ImagePlus, RefreshCw, Trash2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif";

/**
 * Photo d'article.
 * - Téléphone : bouton « Appareil photo » (capture directe) et « Galerie ».
 * - Ordinateur : zone de glisser-déposer + clic pour parcourir.
 * La compression se fait au moment de l'enregistrement (lib/image.ts).
 */
export function PhotoInput({
  file,
  url,
  onChange,
}: {
  file: File | null;
  url: string | null;
  onChange: (next: { file: File | null; url: string | null }) => void;
}) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(url);

  useEffect(() => {
    if (!file) {
      setPreview(url);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file, url]);

  const pick = (list: FileList | null) => {
    const f = list?.[0];
    if (f && f.type.startsWith("image/")) onChange({ file: f, url });
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files);
  };

  return (
    <div>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={galleryRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = "";
        }}
      />

      <AnimatePresence mode="wait" initial={false}>
        {preview ? (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="relative overflow-hidden rounded-xl border border-border bg-surface-muted"
          >
            <img src={preview} alt="Aperçu" className="aspect-[4/3] w-full object-cover md:aspect-[16/10]" />
            <div className="absolute inset-x-0 bottom-0 flex justify-end gap-2 bg-gradient-to-t from-black/50 to-transparent p-3">
              <button
                type="button"
                onClick={() => galleryRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/90 px-3 text-[13px] font-medium text-zinc-900 backdrop-blur transition hover:bg-white"
              >
                <RefreshCw className="size-3.5" />
                Remplacer
              </button>
              <button
                type="button"
                onClick={() => onChange({ file: null, url: null })}
                aria-label="Retirer la photo"
                className="grid size-9 place-items-center rounded-lg bg-white/90 text-zinc-900 backdrop-blur transition hover:bg-white"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {/* Téléphone */}
            <div className="grid grid-cols-2 gap-2 md:hidden">
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                className="flex h-28 flex-col items-center justify-center gap-2 rounded-xl border border-border bg-surface text-sm font-medium transition active:scale-[0.98] active:bg-surface-muted"
              >
                <Camera className="size-6 stroke-[1.5]" />
                Appareil photo
              </button>
              <button
                type="button"
                onClick={() => galleryRef.current?.click()}
                className="flex h-28 flex-col items-center justify-center gap-2 rounded-xl border border-border bg-surface text-sm font-medium transition active:scale-[0.98] active:bg-surface-muted"
              >
                <ImagePlus className="size-6 stroke-[1.5]" />
                Galerie
              </button>
            </div>
            {/* Ordinateur */}
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={cn(
                "hidden h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm transition-colors md:flex",
                dragging
                  ? "border-foreground bg-surface-muted text-foreground"
                  : "border-border-strong text-muted-foreground hover:border-foreground/40 hover:text-foreground",
              )}
            >
              <Upload className="size-5 stroke-[1.5]" />
              <span>
                <span className="font-medium text-foreground">Déposez une photo</span> ou cliquez pour parcourir
              </span>
              <span className="text-xs text-subtle-foreground">JPG, PNG, WebP, HEIC · compressée automatiquement</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
