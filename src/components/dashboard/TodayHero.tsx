import { motion } from "framer-motion";
import { PackagePlus, ShoppingBag, Trophy, TrendingDown, TrendingUp } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { DaySummary } from "@/lib/stats";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { GoalRing } from "./GoalRing";

const fmt = (n: number) => formatMoney(n);

export function TodayHero({
  today,
  record,
  loading,
}: {
  today: DaySummary;
  record: { date: Date; ca: number } | null;
  loading: boolean;
}) {
  const [goal, setGoal] = useLocalStorage<number>("objectif-jour", 0);
  const delta = today.caHier > 0 ? (today.ca - today.caHier) / today.caHier : null;
  const newRecord = !!record && today.ca > record.ca && today.ca > 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-2xl border border-border bg-surface p-5 md:p-6"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full opacity-70 blur-3xl"
        style={{ background: "color-mix(in oklab, var(--accent) 18%, transparent)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-28 left-1/3 size-64 rounded-full opacity-60 blur-3xl"
        style={{ background: "color-mix(in oklab, var(--cat-ocre) 14%, transparent)" }}
      />

      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-accent" />
            </span>
            Encaissé aujourd'hui
          </p>
          {loading ? (
            <Skeleton className="mt-3 h-12 w-56" />
          ) : (
            <AnimatedNumber
              value={today.ca}
              format={fmt}
              className="num mt-2 block text-[40px] font-semibold leading-none tracking-tight md:text-5xl"
            />
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            {delta !== null && (
              <span
                className={cn(
                  "num inline-flex h-6 items-center gap-1 rounded-full px-2 font-medium",
                  delta >= 0 ? "bg-stock-bg text-stock" : "bg-defaut-bg text-defaut",
                )}
              >
                {delta >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                {delta >= 0 ? "+" : ""}
                {Math.round(delta * 100)} % vs hier
              </span>
            )}
            <Pill icon={<ShoppingBag className="size-3.5" />}>
              {today.ventes} vente{today.ventes > 1 ? "s" : ""}
            </Pill>
            <Pill icon={<PackagePlus className="size-3.5" />}>
              {today.ajoutes} ajout{today.ajoutes > 1 ? "s" : ""}
            </Pill>
            {newRecord ? (
              <motion.span
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: [0.6, 1.15, 1], opacity: 1 }}
                className="inline-flex h-6 items-center gap-1 rounded-full bg-reserve-bg px-2 font-medium text-reserve"
              >
                <Trophy className="size-3.5" />
                Nouveau record !
              </motion.span>
            ) : record ? (
              <Pill icon={<Trophy className="size-3.5 text-reserve" />}>
                Record <span className="num">{formatMoney(record.ca)}</span> le {formatDate(record.date.toISOString())}
              </Pill>
            ) : null}
          </div>
        </div>

        <GoalRing value={today.ca} goal={goal} onGoalChange={setGoal} />
      </div>
    </motion.section>
  );
}

function Pill({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="num inline-flex h-6 items-center gap-1 rounded-full border border-border bg-surface/70 px-2 text-muted-foreground backdrop-blur">
      {icon}
      {children}
    </span>
  );
}
