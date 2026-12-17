import { useState } from "react";
import { motion } from "framer-motion";
import { Hourglass, Loader2, Wrench } from "lucide-react";
import { formatPhone } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export function FullScreenLoader() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <Loader2 className="size-5 animate-spin text-muted-foreground" />
    </div>
  );
}

function Screen({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-md text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-full border border-border bg-surface text-muted-foreground [&_svg]:size-5">
          {icon}
        </div>
        <h1 className="mt-5 font-display text-3xl tracking-tight">{title}</h1>
        <div className="mt-2 space-y-3 text-sm text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}

export function NotMemberScreen() {
  const { user, signOut, refreshRole } = useAuth();
  const [checking, setChecking] = useState(false);
  const who = user?.email ?? (user?.phone ? formatPhone(`+${user.phone.replace(/^\+/, "")}`) : "");

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-6">
      <div className="pointer-events-none absolute -right-32 -top-32 size-96 rounded-full bg-accent/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 size-96 rounded-full bg-cat-bleu/10 blur-3xl" />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative max-w-md text-center"
      >
        <motion.div
          animate={{ rotate: [0, 0, 180, 180] }}
          transition={{ duration: 3, repeat: Infinity, times: [0, 0.45, 0.55, 1], ease: "easeInOut" }}
          className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent"
        >
          <Hourglass className="size-7" />
        </motion.div>
        <h1 className="mt-5 font-display text-4xl tracking-tight">Compte créé</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {who && (
            <>
              <span className="font-medium text-foreground">{who}</span> est bien enregistré.{" "}
            </>
          )}
          Le gérant de la boutique doit maintenant valider votre accès depuis Réglages &gt; Équipe. Cette page
          s'ouvrira toute seule dès que c'est fait.
        </p>
        <div className="mt-6 flex justify-center gap-2.5">
          <Button
            variant="accent"
            loading={checking}
            onClick={async () => {
              setChecking(true);
              await refreshRole();
              setChecking(false);
            }}
          >
            Vérifier maintenant
          </Button>
          <Button variant="secondary" onClick={() => void signOut()}>
            Changer de compte
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

export function SetupMissingScreen() {
  return (
    <Screen icon={<Wrench />} title="Configuration manquante">
      <p>
        Renseignez <code className="rounded bg-surface-muted px-1 py-0.5 text-foreground">VITE_SUPABASE_URL</code> et{" "}
        <code className="rounded bg-surface-muted px-1 py-0.5 text-foreground">VITE_SUPABASE_ANON_KEY</code> dans{" "}
        <code className="rounded bg-surface-muted px-1 py-0.5 text-foreground">.env.local</code> (ou dans les
        variables d'environnement Vercel / Netlify), puis relancez.
      </p>
    </Screen>
  );
}
