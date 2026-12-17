import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { authErrorMessage, readAuthErrorFromUrl } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export type Role = "gerant" | "vendeuse";

interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  /** undefined : vérification en cours ; null : compte pas encore validé. */
  role: Role | null | undefined;
  /** Vrai après un clic sur le lien « mot de passe oublié ». */
  recovery: boolean;
  /** Erreur ramenée par un lien reçu par email (confirmation expirée, etc.). */
  redirectError: string | null;
  clearRedirectError: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, nom: string) => Promise<{ needsConfirmation: boolean }>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  refreshRole: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

function fail(error: { message: string } | null): void {
  if (error) throw new Error(authErrorMessage(error.message));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<Role | null | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);
  const [redirectError, setRedirectError] = useState<string | null>(() => readAuthErrorFromUrl());


  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      setSession(next);
      setLoading(false);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id;

  const refreshRole = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase.from("membres").select("role").eq("user_id", userId).maybeSingle();
    setRole(error ? null : ((data?.role as Role | undefined) ?? null));
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setRole(undefined);
      return;
    }
    setRole(undefined);
    void refreshRole();

    // Validation par le gérant : l'accès s'ouvre sans recharger la page
    const channel = supabase
      .channel(`membre-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "membres", filter: `user_id=eq.${userId}` },
        () => void refreshRole(),
      )
      .subscribe();
    const poll = window.setInterval(() => void refreshRole(), 30000);
    return () => {
      window.clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [userId, refreshRole]);

  const value: AuthState = {
    session,
    user: session?.user ?? null,
    loading,
    role,
    recovery,
    redirectError,
    clearRedirectError: () => setRedirectError(null),
    refreshRole,

    signIn: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      fail(error);
    },

    signUp: async (email, password, nom) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { nom, full_name: nom }, emailRedirectTo: window.location.origin },
      });
      fail(error);
      return { needsConfirmation: !data.session };
    },

    sendPasswordReset: async (email) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/nouveau-mot-de-passe`,
      });
      fail(error);
    },

    updatePassword: async (password) => {
      const { error } = await supabase.auth.updateUser({ password });
      fail(error);
      setRecovery(false);
    },

    signOut: async () => {
      await supabase.auth.signOut();
      setRole(undefined);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return ctx;
}
