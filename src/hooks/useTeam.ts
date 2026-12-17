import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Role } from "@/context/AuthContext";
import type { ProfilRow } from "@/types/database";

export interface TeamMember extends ProfilRow {
  role: Role | null;
}

/** Équipe de la boutique (réservé au gérant : la RLS filtre côté serveur). */
export function useTeam(enabled: boolean) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!enabled) return;
    const [profils, membres] = await Promise.all([
      supabase.from("profils").select("*").order("created_at", { ascending: false }),
      supabase.from("membres").select("user_id, role"),
    ]);
    if (profils.error || membres.error) {
      setError((profils.error ?? membres.error)?.message ?? "Erreur");
    } else {
      const roles = new Map(membres.data.map((m) => [m.user_id, m.role as Role]));
      setMembers(profils.data.map((p) => ({ ...p, role: roles.get(p.user_id) ?? null })));
      setError(null);
    }
    setLoading(false);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    void load();
    const channel = supabase
      .channel("equipe")
      .on("postgres_changes", { event: "*", schema: "public", table: "membres" }, () => void load())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [enabled, load]);

  const setRole = useCallback(
    async (userId: string, role: Role | null) => {
      setMembers((list) => list.map((m) => (m.user_id === userId ? { ...m, role } : m)));
      const res =
        role === null
          ? await supabase.from("membres").delete().eq("user_id", userId)
          : await supabase.from("membres").upsert({ user_id: userId, role }, { onConflict: "user_id" });
      if (res.error) {
        await load();
        throw new Error(res.error.message);
      }
    },
    [load],
  );

  return { members, loading, error, reload: load, setRole };
}
