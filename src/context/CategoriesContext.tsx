import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { colorVar, fallbackColor, shortName } from "@/lib/categories";
import { sizesForType } from "@/lib/constants";
import { supabase } from "@/lib/supabase";
import type { Categorie, CouleurCategorie, TypeTaille } from "@/types/article";

export interface CategoryInput {
  nom: string;
  couleur: CouleurCategorie;
  type_taille: TypeTaille;
}

interface CategoriesState {
  categories: Categorie[];
  loading: boolean;
  get: (nom: string) => Categorie | undefined;
  color: (nom: string) => string;
  sizes: (nom: string) => string[];
  typeOf: (nom: string) => TypeTaille;
  short: (nom: string) => string;
  createCategory: (input: CategoryInput) => Promise<Categorie>;
  updateCategory: (id: string, input: Partial<CategoryInput>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
}

const CategoriesContext = createContext<CategoriesState | null>(null);

const byOrder = (a: Categorie, b: Categorie) => a.ordre - b.ordre || a.nom.localeCompare(b.nom, "fr");

function friendly(message: string): string {
  if (/duplicate key|unique/i.test(message)) return "Une catégorie porte déjà ce nom.";
  if (/foreign key|violates/i.test(message)) return "Des articles utilisent encore cette catégorie.";
  if (/row-level security|permission/i.test(message)) return "Seul le gérant peut modifier ou supprimer une catégorie.";
  return message;
}

export function CategoriesProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data } = await supabase.from("categories").select("*").order("ordre");
    if (data) setCategories([...data].sort(byOrder));
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    const channel = supabase
      .channel("categories-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, () => void load())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load]);

  const map = useMemo(() => new Map(categories.map((c) => [c.nom, c])), [categories]);

  const createCategory = useCallback(async (input: CategoryInput) => {
    const nom = input.nom.trim().replace(/\s+/g, " ");
    if (!nom) throw new Error("Donnez un nom à la catégorie.");
    const ordre = (categories.at(-1)?.ordre ?? 0) + 10;
    const { data, error } = await supabase
      .from("categories")
      .insert({ ...input, nom, ordre })
      .select()
      .single();
    if (error) throw new Error(friendly(error.message));
    setCategories((list) => [...list.filter((c) => c.id !== data.id), data].sort(byOrder));
    return data;
  }, [categories]);

  const updateCategory = useCallback(async (id: string, input: Partial<CategoryInput>) => {
    const patch = input.nom !== undefined ? { ...input, nom: input.nom.trim().replace(/\s+/g, " ") } : input;
    if (patch.nom === "") throw new Error("Donnez un nom à la catégorie.");
    const { data, error } = await supabase.from("categories").update(patch).eq("id", id).select().single();
    if (error) throw new Error(friendly(error.message));
    setCategories((list) => list.map((c) => (c.id === id ? data : c)).sort(byOrder));
  }, []);

  const deleteCategory = useCallback(async (id: string) => {
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) throw new Error(friendly(error.message));
    setCategories((list) => list.filter((c) => c.id !== id));
  }, []);

  const value = useMemo<CategoriesState>(() => {
    const typeOf = (nom: string): TypeTaille => map.get(nom)?.type_taille ?? "libre";
    return {
      categories,
      loading,
      get: (nom) => map.get(nom),
      color: (nom) => colorVar(map.get(nom)?.couleur ?? fallbackColor(nom)),
      typeOf,
      sizes: (nom) => sizesForType(typeOf(nom)),
      short: shortName,
      createCategory,
      updateCategory,
      deleteCategory,
    };
  }, [categories, loading, map, createCategory, updateCategory, deleteCategory]);

  return <CategoriesContext.Provider value={value}>{children}</CategoriesContext.Provider>;
}

export function useCategories(): CategoriesState {
  const ctx = useContext(CategoriesContext);
  if (!ctx) throw new Error("useCategories doit être utilisé dans <CategoriesProvider>");
  return ctx;
}
