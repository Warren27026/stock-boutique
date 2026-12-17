import { useEffect, useRef, useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, MailCheck, User } from "lucide-react";
import { AuthShowcase } from "@/components/auth/AuthShowcase";
import { SHOP_NAME } from "@/components/layout/nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { useAuth } from "@/context/AuthContext";
import { errorMessage } from "@/lib/utils";

type Mode = "connexion" | "inscription" | "oubli";

const slide = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
  transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] as const },
};

export function LoginPage() {
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>("connexion");
  if (user) return <Navigate to="/" replace />;

  return (
    <div className="grid min-h-dvh md:grid-cols-[1.1fr_1fr]">
      <AuthShowcase />

      <div className="relative flex items-center justify-center overflow-hidden px-6 py-12">
        {/* touche de couleur sur mobile */}
        <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent/15 blur-3xl md:hidden" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-cat-bleu/15 blur-3xl md:hidden" />

        <div className="relative w-full max-w-sm">
          <motion.span
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 16 }}
            className="grid size-11 place-items-center rounded-xl bg-accent font-display text-2xl italic text-accent-foreground md:hidden"
          >
            {SHOP_NAME.charAt(0)}
          </motion.span>

          <AnimatePresence mode="wait" initial={false}>
            {mode === "connexion" || mode === "inscription" ? (
              <motion.div key="main" {...slide}>
                <h1 className="mt-6 font-display text-4xl tracking-tight md:mt-0">
                  {mode === "connexion" ? "Bon retour" : "Créer un compte"}
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {mode === "connexion"
                    ? "Connectez-vous pour retrouver la boutique."
                    : "Le gérant valide ensuite votre accès."}
                </p>

                <Segmented
                  className="mt-6 grid w-full grid-cols-2"
                  value={mode}
                  onChange={setMode}
                  options={[
                    { value: "connexion", label: "Connexion" },
                    { value: "inscription", label: "Inscription" },
                  ]}
                />

                <div className="mt-6" />
                <EmailForm mode={mode} onForgot={() => setMode("oubli")} />
              </motion.div>
            ) : (
              <motion.div key="forgot" {...slide}>
                <BackButton onClick={() => setMode("connexion")} />
                <ForgotFlow />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground md:mt-0"
    >
      <ArrowLeft className="size-4" />
      Retour à la connexion
    </button>
  );
}

function ErrorBox({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.p
          initial={{ opacity: 0, height: 0, marginTop: 0 }}
          animate={{ opacity: 1, height: "auto", marginTop: 16, x: [0, -6, 6, -3, 3, 0] }}
          exit={{ opacity: 0, height: 0, marginTop: 0 }}
          transition={{ duration: 0.35 }}
          className="overflow-hidden rounded-lg border border-defaut-border bg-defaut-bg px-3 py-2 text-sm text-defaut"
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function PasswordInput(props: { id: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <Input
      id={props.id}
      type={show ? "text" : "password"}
      autoComplete={props.autoComplete}
      required
      minLength={6}
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
      leading={<Lock />}
      trailing={
        <button
          type="button"
          aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          onClick={() => setShow((s) => !s)}
          className="grid size-8 place-items-center rounded-md text-subtle-foreground hover:text-foreground"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
    />
  );
}

function EmailForm({ mode, onForgot }: { mode: "connexion" | "inscription"; onForgot: () => void }) {
  const { signIn, signUp, redirectError, clearRedirectError } = useAuth();
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(redirectError);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (redirectError) clearRedirectError();
  }, [redirectError, clearRedirectError]);

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setError(null);
  }, [mode]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "connexion") {
        await signIn(email.trim(), password);
      } else {
        if (password.length < 6) throw new Error("Le mot de passe doit contenir au moins 6 caractères.");
        const { needsConfirmation } = await signUp(email.trim(), password, nom.trim());
        if (needsConfirmation) setSentTo(email.trim());
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (sentTo) {
    return <CheckInbox email={sentTo} text="Cliquez sur le lien reçu pour activer votre compte. Vous resterez connecté ensuite." />;
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <AnimatePresence initial={false}>
        {mode === "inscription" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Field label="Prénom et nom" htmlFor="nom">
              <Input
                id="nom"
                autoComplete="name"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                leading={<User />}
                placeholder="Camille Martin"
              />
            </Field>
          </motion.div>
        )}
      </AnimatePresence>
      <Field label="Email" htmlFor="email">
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leading={<Mail />}
          placeholder="vous@boutique.fr"
        />
      </Field>
      <div>
        <Field label="Mot de passe" htmlFor="password" hint={mode === "inscription" ? "6 caractères minimum" : undefined}>
          <PasswordInput
            id="password"
            value={password}
            onChange={setPassword}
            autoComplete={mode === "connexion" ? "current-password" : "new-password"}
          />
        </Field>
        {mode === "connexion" && (
          <button
            type="button"
            onClick={onForgot}
            className="mt-2 text-[13px] font-medium text-accent underline-offset-4 hover:underline"
          >
            Mot de passe oublié ?
          </button>
        )}
      </div>

      <ErrorBox message={error} />

      <Button type="submit" variant="accent" size="lg" loading={loading} className="w-full">
        {mode === "connexion" ? "Se connecter" : "Créer mon compte"}
      </Button>
    </form>
  );
}

function CheckInbox({ email, text }: { email: string; text: string }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
      <motion.div
        initial={{ y: -10, rotate: -8 }}
        animate={{ y: [0, -6, 0], rotate: 0 }}
        transition={{ y: { repeat: Infinity, duration: 2.4, ease: "easeInOut" } }}
        className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent"
      >
        <MailCheck className="size-7" />
      </motion.div>
      <p className="mt-4 font-medium">Vérifiez votre boîte mail</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Un email a été envoyé à <span className="font-medium text-foreground">{email}</span>. {text}
      </p>
    </motion.div>
  );
}

function ForgotFlow() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await sendPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="mt-8">
        <CheckInbox email={email} text="Suivez le lien pour choisir un nouveau mot de passe." />
      </div>
    );
  }

  return (
    <form onSubmit={submit}>
      <h1 className="mt-4 font-display text-4xl tracking-tight">Mot de passe oublié</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">Recevez un lien pour en choisir un nouveau.</p>
      <Field label="Email" htmlFor="reset-email" className="mt-6">
        <Input
          id="reset-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leading={<Mail />}
        />
      </Field>
      <ErrorBox message={error} />
      <Button type="submit" variant="accent" size="lg" loading={loading} className="mt-5 w-full">
        Envoyer le lien
      </Button>
    </form>
  );
}

export function NewPasswordScreen() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    setLoading(true);
    try {
      await updatePassword(password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <h1 className="font-display text-4xl tracking-tight">Nouveau mot de passe</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">Choisissez-le, vous serez connecté juste après.</p>
        <Field label="Mot de passe" htmlFor="new-password" hint="6 caractères minimum" className="mt-6">
          <PasswordInput id="new-password" value={password} onChange={setPassword} autoComplete="new-password" />
        </Field>
        <ErrorBox message={error} />
        <Button type="submit" variant="accent" size="lg" loading={loading} className="mt-5 w-full">
          Enregistrer
        </Button>
      </motion.form>
    </div>
  );
}
