import { useMemo, type ReactNode } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { ArrowUpRight, Banknote, Boxes, Clock, Flame, PiggyBank, Tag, Trophy } from "lucide-react";
import { CategoryBreakdown } from "@/components/dashboard/CategoryBreakdown";
import { ExportMenu } from "@/components/dashboard/ExportMenu";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { RecentSales } from "@/components/dashboard/RecentSales";
import { Reservations } from "@/components/dashboard/Reservations";
import { SalesChart } from "@/components/dashboard/SalesChart";
import { Spotlight } from "@/components/dashboard/Spotlight";
import { StatCard } from "@/components/dashboard/StatCard";
import { TodayHero } from "@/components/dashboard/TodayHero";
import { TopSellers } from "@/components/dashboard/TopSellers";
import { PageTransition } from "@/components/layout/PageTransition";
import { Segmented } from "@/components/ui/segmented";
import { useArticles } from "@/context/ArticlesContext";
import { useAuth } from "@/context/AuthContext";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import {
  DORMANT_DAYS,
  PERIOD_OPTIONS,
  bestDay,
  categoryBreakdown,
  computeStats,
  dormantItems,
  inPeriod,
  salesSeries,
  todaySummary,
  topSellers,
  type Period,
} from "@/lib/stats";
import { formatMoney } from "@/lib/utils";

const fmtMoney = (n: number) => formatMoney(n);
const fmtInt = (n: number) => Math.round(n).toLocaleString("fr-FR");

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "Bonne nuit";
  if (h < 18) return "Bonjour";
  return "Bonsoir";
}

function firstName(meta: Record<string, unknown> | undefined, email: string | undefined): string {
  const raw = (meta?.nom ?? meta?.full_name ?? meta?.name) as string | undefined;
  if (raw) return raw.split(" ")[0] ?? raw;
  if (email) {
    const p = email.split("@")[0] ?? "";
    return p.charAt(0).toUpperCase() + p.slice(1).split(/[._-]/)[0];
  }
  return "";
}

export function DashboardPage() {
  const { articles, loading } = useArticles();
  const { user } = useAuth();
  const [period, setPeriod] = useLocalStorage<Period>("dashboard-period", "30j");

  const today = useMemo(() => todaySummary(articles), [articles]);
  const record = useMemo(() => bestDay(articles), [articles]);
  const stats = useMemo(() => computeStats(articles, period), [articles, period]);
  const series = useMemo(() => salesSeries(articles, period), [articles, period]);
  const parCategorie = useMemo(() => categoryBreakdown(articles, period), [articles, period]);
  const top = useMemo(() => topSellers(articles, period, 5), [articles, period]);
  const dormants = useMemo(() => dormantItems(articles), [articles]);
  const reserves = useMemo(
    () =>
      articles
        .filter((a) => a.statut === "Réservé")
        .sort((a, b) => (a.reservation_echeance ?? "9999-12-31").localeCompare(b.reservation_echeance ?? "9999-12-31") || (a.reserved_at ?? a.created_at).localeCompare(b.reserved_at ?? b.created_at)),
    [articles],
  );
  const recent = useMemo(
    () =>
      articles
        .filter((a) => a.statut === "Vendu" && inPeriod(a.sold_at, period))
        .sort((a, b) => (b.sold_at ?? "").localeCompare(a.sold_at ?? ""))
        .slice(0, 6),
    [articles, period],
  );

  const name = firstName(user?.user_metadata, user?.email ?? undefined);
  const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const periodLabel = PERIOD_OPTIONS.find((p) => p.value === period)?.label ?? "";

  return (
    <PageTransition>
      {/* En-tête */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <motion.p
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-subtle-foreground"
          >
            <span className="size-1.5 rounded-full bg-accent" />
            {date}
          </motion.p>
          <h1 className="mt-1 font-display text-[38px] leading-[1.05] tracking-tight md:text-[46px]">
            <span className="inline-block overflow-hidden pb-1 align-bottom">
              <motion.span
                className="inline-block"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                {greeting()}
                {name && ","}
              </motion.span>
            </span>{" "}
            {name && (
              <span className="inline-block overflow-hidden pb-1 align-bottom">
                <motion.span
                  className="inline-block italic text-accent"
                  initial={{ y: "105%" }}
                  animate={{ y: 0 }}
                  transition={{ delay: 0.08, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                >
                  {name}
                </motion.span>
              </span>
            )}
            <motion.span
              className="ml-2 inline-block origin-[70%_70%]"
              initial={{ rotate: 0 }}
              animate={{ rotate: [0, 18, -8, 18, 0] }}
              transition={{ delay: 0.6, duration: 1.1 }}
              aria-hidden
            >
              👋
            </motion.span>
          </h1>
        </div>
        <div className="hidden md:block">
          <ExportMenu articles={articles} period={period} />
        </div>
      </header>

      {/* Aujourd'hui + actions rapides */}
      <div className="space-y-3">
        <TodayHero today={today} record={record} loading={loading} />
        <QuickActions articles={articles} period={period} />
      </div>

      {/* Période */}
      <div className="mb-3 mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl tracking-tight">Vue d'ensemble</h2>
        <div className="-mx-4 overflow-x-auto px-4 scrollbar-none md:mx-0 md:px-0">
          <Segmented options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
        </div>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          index={0}
          loading={loading}
          label="Chiffre d'affaires"
          color="var(--accent)"
          icon={<Banknote />}
          value={stats.caReel}
          format={fmtMoney}
          hint={
            <span className="num">
              {stats.unitesVendues} vendu{stats.unitesVendues > 1 ? "s" : ""} · {periodLabel}
            </span>
          }
        />
        <StatCard
          index={1}
          loading={loading}
          label="Bénéfice estimé"
          color="var(--stock)"
          icon={<PiggyBank />}
          value={stats.benefice}
          format={fmtMoney}
          tone={stats.benefice < 0 ? "negative" : undefined}
          hint={
            stats.ventesSansPrixAchat > 0
              ? `${stats.ventesSansPrixAchat} vente${stats.ventesSansPrixAchat > 1 ? "s" : ""} sans prix d'achat`
              : stats.caReel > 0
                ? <span className="num">Marge {Math.round((stats.benefice / stats.caReel) * 100)} %</span>
                : "Sur les ventes de la période"
          }
        />
        <StatCard
          index={2}
          loading={loading}
          label="Valeur du stock"
          color="var(--cat-bleu)"
          icon={<Tag />}
          value={stats.valeurStock}
          format={fmtMoney}
          hint="Prix affichés, en stock"
        />
        <StatCard
          index={3}
          loading={loading}
          label="Articles en stock"
          color="var(--cat-ocre)"
          icon={<Boxes />}
          value={stats.unitesEnStock}
          format={fmtInt}
          hint={
            <span className="num">
              {stats.unitesReservees} réservé{stats.unitesReservees > 1 ? "s" : ""}
              {stats.unitesDefaut > 0 && ` · ${stats.unitesDefaut} en retour`}
            </span>
          }
        />
      </section>

      <section className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card
          title="Ventes"
          subtitle={`Encaissé par ${period === "12m" ? "mois" : period === "12s" ? "semaine" : "jour"}`}
          aside={
            !loading && stats.panierMoyen > 0 ? (
              <p className="text-right text-xs text-muted-foreground">
                Panier moyen <span className="num font-medium text-foreground">{formatMoney(stats.panierMoyen)}</span>
                {stats.remiseMoyenne > 0.005 && (
                  <span className="num block">Remise moyenne {Math.round(stats.remiseMoyenne * 100)} %</span>
                )}
              </p>
            ) : null
          }
        >
          <SalesChart data={series} loading={loading} />
        </Card>
        <Card title="Par catégorie" subtitle="Part du chiffre d'affaires">
          <CategoryBreakdown data={parCategorie} loading={loading} />
        </Card>
      </section>

      <section className="mt-3 grid gap-3 lg:grid-cols-2">
        <Card title="Meilleures ventes" subtitle={periodLabel} icon={<Trophy />} iconColor="var(--cat-ocre)">
          <TopSellers items={top} loading={loading} />
        </Card>
        <Card
          title="Réservations"
          subtitle={reserves.length ? `${reserves.length} article${reserves.length > 1 ? "s" : ""} de côté` : "Rien de côté"}
          icon={<Clock />}
          iconColor="var(--reserve)"
        >
          <Reservations items={reserves} />
        </Card>
      </section>

      <section className="mt-3">
        <Card
          title="À mettre en avant"
          subtitle={
            dormants.length
              ? `${dormants.length} article${dormants.length > 1 ? "s" : ""} en stock depuis plus de ${DORMANT_DAYS} jours : vitrine ou promo ?`
              : "Le stock tourne bien"
          }
          icon={<Flame />}
          iconColor="var(--accent)"
        >
          <Spotlight items={dormants} />
        </Card>
      </section>

      <section className="mt-3">
        <Card
          title="Dernières ventes"
          aside={
            <Link
              to="/ventes"
              className="flex items-center gap-1 text-[13px] font-medium text-muted-foreground transition-colors hover:text-accent"
            >
              Tout voir
              <ArrowUpRight className="size-3.5" />
            </Link>
          }
        >
          <RecentSales sales={recent} loading={loading} />
        </Card>
      </section>

      <div className="mt-6 flex justify-center md:hidden">
        <ExportMenu articles={articles} period={period} />
      </div>
    </PageTransition>
  );
}

function Card({
  title,
  subtitle,
  aside,
  icon,
  iconColor,
  children,
}: {
  title: string;
  subtitle?: string;
  aside?: ReactNode;
  icon?: ReactNode;
  iconColor?: string;
  children: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-xl border border-border bg-surface p-4 md:p-5"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {icon && (
            <span
              className="grid size-8 shrink-0 place-items-center rounded-lg [&_svg]:size-4"
              style={{ background: `color-mix(in oklab, ${iconColor ?? "var(--accent)"} 14%, var(--surface))`, color: iconColor }}
            >
              {icon}
            </span>
          )}
          <div>
            <h2 className="text-sm font-semibold">{title}</h2>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        {aside}
      </div>
      {children}
    </motion.div>
  );
}
