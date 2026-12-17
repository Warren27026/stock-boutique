import { useState } from "react";
import { Footprints, Gem, Shirt, Tag } from "lucide-react";
import { useCategories } from "@/context/CategoriesContext";
import { tint } from "@/lib/categories";
import { cn } from "@/lib/utils";
import type { TypeTaille } from "@/types/article";

const ICONS: Record<TypeTaille, typeof Shirt> = {
  vetement: Shirt,
  chaussure: Footprints,
  unique: Gem,
  libre: Tag,
};

export function CategoryIcon({ categorie, className }: { categorie: string; className?: string }) {
  const { typeOf } = useCategories();
  const Icon = ICONS[typeOf(categorie)];
  return <Icon className={className} />;
}

export function ArticleImage({
  src,
  alt,
  categorie,
  className,
  iconClassName,
  dimmed,
}: {
  src: string | null;
  alt: string;
  categorie: string;
  className?: string;
  iconClassName?: string;
  dimmed?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const { color } = useCategories();
  const showImg = src && !failed;
  const c = color(categorie);

  return (
    <div
      className={cn("relative overflow-hidden bg-surface-muted", className)}
      style={showImg ? undefined : { background: tint(c, dimmed ? 6 : 12) }}
    >
      {showImg ? (
        <>
          {!loaded && <div className="skeleton absolute inset-0" />}
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={cn(
              "size-full object-cover transition-[opacity,filter,transform] duration-500",
              loaded ? "opacity-100" : "opacity-0",
              dimmed && "grayscale-[0.6] opacity-70",
            )}
          />
        </>
      ) : (
        <div className={cn("grid size-full place-items-center", dimmed && "opacity-50")} style={{ color: c }}>
          <CategoryIcon categorie={categorie} className={cn("size-6 stroke-[1.25]", iconClassName)} />
        </div>
      )}
    </div>
  );
}
