import { AnimatePresence, motion } from "framer-motion";
import { Check, Crown, LayoutList, LogOut, Moon, Pencil, Plus, RefreshCw, Sun, Trash2, UserMinus, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { CategoryEditor } from "@/components/articles/CategoryEditor";
import { DataProtection } from "@/components/dashboard/DataProtection";
import { CategoryIcon } from "@/components/articles/ArticleImage";
import { useCategories } from "@/context/CategoriesContext";
import { TYPE_TAILLE_LABEL, tint } from "@/lib/categories";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageTransition } from "@/components/layout/PageTransition";
import { SHOP_NAME } from "@/components/layout/nav";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Menu } from "@/components/ui/menu";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { useArticles } from "@/context/ArticlesContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useTeam, type TeamMember } from "@/hooks/useTeam";
import { useTheme, type Theme } from "@/hooks/useTheme";
import { formatPhone } from "@/lib/auth";
import { cn, errorMessage, relativeDate } from "@/lib/utils";

const SHORTCUTS: [string[], string][] = [
  [["N"], "Ajouter un article"],
  [["/"], "Rechercher dans le stock"],
  [["V"], "Basculer grille / liste"],
  [["1"], "Tableau de bord"],
  [["2"], "Stock"],
  [["3"], "Ventes"],
  [["4"], "Réglages"],
  [["Ctrl", "↵"], "Enregistrer le formulaire"],
  [["Échap"], "Fermer un panneau"],
];

const PROVIDER_LABEL: Record<string, string> = {
  email: "Email",
  google: "Google",
  apple: "Apple",
  phone: "Téléphone",
};

export function SettingsPage() {
  const { user, role, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { articles } = useArticles();
  const isManager = role === "gerant";

  return (
    <PageTransition>
      <PageHeader eyebrow={SHOP_NAME} title="Réglages" />

      <div className="max-w-3xl space-y-3">
        {isManager && <TeamSection currentUserId={user?.id ?? ""} />}

        <CategoriesSection isManager={isManager} />

        <Section title="Apparence">
          <Segmented<Theme>
            value={theme}
            onChange={setTheme}
            options={[
              { value: "light", label: "Clair" },
              { value: "dark", label: "Sombre" },
            ]}
          />
          <motion.span
            key={theme}
            initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            className="hidden text-accent sm:block"
          >
            {theme === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />}
          </motion.span>
        </Section>

        <Section
          title="Mon compte"
          description={`${user?.email ?? (user?.phone ? formatPhone(`+${user.phone.replace(/^\+/, "")}`) : "")} · ${
            isManager ? "Gérant" : "Vendeuse"
          }`}
        >
          <Button variant="secondary" onClick={() => void signOut()}>
            <LogOut />
            Se déconnecter
          </Button>
        </Section>

        <Section title="Données" description={`${articles.length} lignes dans la base`}>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-stock opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-stock" />
            </span>
            Synchronisées en temps réel
          </span>
        </Section>

        {isManager && <DataProtection />}

        <div className="hidden rounded-xl border border-border bg-surface p-5 md:block">
          <h2 className="text-sm font-semibold">Raccourcis clavier</h2>
          <dl className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
            {SHORTCUTS.map(([keys, label]) => (
              <div key={label} className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="flex gap-1">
                  {keys.map((k) => (
                    <Kbd key={k}>{k}</Kbd>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </PageTransition>
  );
}

function CategoriesSection({ isManager }: { isManager: boolean }) {
  const cat = useCategories();
  const { articles } = useArticles();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of articles) if (a.statut !== "Vendu") m.set(a.categorie, (m.get(a.categorie) ?? 0) + a.quantite);
    return m;
  }, [articles]);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-border p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent">
            <LayoutList className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Catégories</h2>
            <p className="text-sm text-muted-foreground">
              {cat.categories.length} catégorie{cat.categories.length > 1 ? "s" : ""}
              {!isManager && " · seul le gérant peut modifier ou supprimer"}
            </p>
          </div>
        </div>
        {!adding && (
          <Button variant="accent" size="sm" onClick={() => setAdding(true)}>
            <Plus />
            Ajouter
          </Button>
        )}
      </div>

      <AnimatePresence>
        {adding && (
          <div className="border-b border-border p-4">
            <CategoryEditor
              submitLabel="Créer la catégorie"
              onCancel={() => setAdding(false)}
              onSubmit={async (input) => {
                const c = await cat.createCategory(input);
                setAdding(false);
                toast.success("Catégorie créée", c.nom);
              }}
            />
          </div>
        )}
      </AnimatePresence>

      <ul>
        <AnimatePresence initial={false}>
          {cat.categories.map((c, i) => {
            const color = cat.color(c.nom);
            const n = counts.get(c.nom) ?? 0;
            return (
              <motion.li
                key={c.id}
                layout
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0, transition: { delay: i * 0.03 } }}
                exit={{ opacity: 0, height: 0 }}
                className="border-b border-border last:border-b-0"
              >
                {editing === c.id ? (
                  <div className="p-4">
                    <CategoryEditor
                      initial={c}
                      submitLabel="Enregistrer"
                      onCancel={() => setEditing(null)}
                      onSubmit={async (input) => {
                        await cat.updateCategory(c.id, input);
                        setEditing(null);
                        toast.success("Catégorie modifiée", input.nom);
                      }}
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-3 px-5 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg" style={{ background: tint(color, 16), color }}>
                      <CategoryIcon categorie={c.nom} className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{c.nom}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        <span className="num">{n}</span> en stock · {TYPE_TAILLE_LABEL[c.type_taille]}
                      </p>
                    </div>
                    {isManager && (
                      <div className="flex shrink-0 gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`Modifier ${c.nom}`} onClick={() => setEditing(c.id)}>
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Supprimer ${c.nom}`}
                          className="hover:text-defaut"
                          onClick={async () => {
                            try {
                              await cat.deleteCategory(c.id);
                              toast.success("Catégorie supprimée", c.nom);
                            } catch (e) {
                              toast.error("Suppression impossible", errorMessage(e));
                            }
                          }}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}

function TeamSection({ currentUserId }: { currentUserId: string }) {
  const { members, loading, error, reload, setRole } = useTeam(true);
  const toast = useToast();
  const pending = members.filter((m) => m.role === null);
  const active = members.filter((m) => m.role !== null);

  const change = async (m: TeamMember, role: TeamMember["role"], message: string) => {
    try {
      await setRole(m.user_id, role);
      toast.success(message, displayName(m));
    } catch (e) {
      toast.error("Action impossible", errorMessage(e));
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-border p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent">
            <Users className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Équipe</h2>
            <p className="text-sm text-muted-foreground">
              {pending.length > 0
                ? `${pending.length} compte${pending.length > 1 ? "s" : ""} en attente de validation`
                : "Validez ici les nouveaux comptes"}
            </p>
          </div>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Actualiser" onClick={() => void reload()}>
          <RefreshCw />
        </Button>
      </div>

      {error && <p className="px-5 py-4 text-sm text-defaut">{error}</p>}

      {loading ? (
        <div className="space-y-3 p-5">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <ul>
          <AnimatePresence initial={false}>
            {[...pending, ...active].map((m, i) => (
              <motion.li
                key={m.user_id}
                layout
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0, transition: { delay: i * 0.03 } }}
                exit={{ opacity: 0 }}
                className={cn(
                  "flex items-center gap-3 border-b border-border px-5 py-3 last:border-b-0",
                  m.role === null && "bg-accent-soft/60",
                )}
              >
                <Avatar member={m} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                    {displayName(m)}
                    {m.user_id === currentUserId && <span className="text-xs text-subtle-foreground">(vous)</span>}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {PROVIDER_LABEL[m.fournisseur ?? "email"] ?? m.fournisseur} · inscrit {relativeDate(m.created_at)}
                  </p>
                </div>

                {m.role === null ? (
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" variant="accent" onClick={() => void change(m, "vendeuse", "Accès validé")}>
                      <Check />
                      <span className="hidden sm:inline">Valider</span>
                    </Button>
                  </div>
                ) : (
                  <div className="flex shrink-0 items-center gap-2">
                    <RoleBadge role={m.role} />
                    {m.user_id !== currentUserId && (
                      <Menu
                        align="end"
                        label="Gérer le membre"
                        items={[
                          m.role === "vendeuse"
                            ? { key: "promote", label: "Nommer gérant", icon: <Crown />, onSelect: () => void change(m, "gerant", "Nommé gérant") }
                            : { key: "demote", label: "Passer vendeuse", icon: <Users />, onSelect: () => void change(m, "vendeuse", "Rôle modifié") },
                          { key: "revoke", label: "Retirer l'accès", icon: <UserMinus />, tone: "danger", onSelect: () => void change(m, null, "Accès retiré") },
                        ]}
                        trigger={(props) => (
                          <Button size="sm" variant="secondary" {...props}>
                            Gérer
                          </Button>
                        )}
                      />
                    )}
                  </div>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      {!loading && pending.length > 0 && (
        <div className="border-t border-border px-5 py-3">
          <Button
            variant="accent"
            size="sm"
            onClick={() => {
              pending.forEach((m) => void change(m, "vendeuse", "Accès validé"));
            }}
          >
            <Check />
            Tout valider ({pending.length})
          </Button>
        </div>
      )}
    </div>
  );
}

function displayName(m: TeamMember): string {
  return m.nom || m.email || (m.telephone ? formatPhone(`+${m.telephone.replace(/^\+/, "")}`) : "Compte sans nom");
}

const AVATAR_COLORS = ["var(--cat-bleu)", "var(--cat-framboise)", "var(--cat-ocre)", "var(--cat-sauge)", "var(--accent)"];

function Avatar({ member }: { member: TeamMember }) {
  const name = displayName(member);
  const color = AVATAR_COLORS[[...member.user_id].reduce((s, c) => s + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  if (member.avatar_url) {
    return <img src={member.avatar_url} alt="" className="size-9 shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" />;
  }
  return (
    <span
      className="grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold"
      style={{ background: `color-mix(in oklab, ${color} 18%, var(--surface))`, color }}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function RoleBadge({ role }: { role: "gerant" | "vendeuse" }) {
  return (
    <span
      className={cn(
        "hidden h-6 items-center gap-1 rounded-full border px-2 text-xs font-medium sm:inline-flex",
        role === "gerant" ? "border-accent/30 bg-accent-soft text-accent" : "border-border text-muted-foreground",
      )}
    >
      {role === "gerant" && <Crown className="size-3" />}
      {role === "gerant" ? "Gérant" : "Vendeuse"}
    </span>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="mt-0.5 truncate text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="flex items-center gap-3">{children}</div>
    </div>
  );
}
