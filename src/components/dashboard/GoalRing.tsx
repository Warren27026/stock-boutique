import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Target } from "lucide-react";
import { Burst } from "@/components/ui/burst";
import { CURRENCY_SYMBOL, formatMoney, parseDecimal } from "@/lib/utils";

/** Anneau de progression vers l'objectif du jour, modifiable en un clic. */
export function GoalRing({
  value,
  goal,
  onGoalChange,
}: {
  value: number;
  goal: number;
  onGoalChange: (n: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(goal ? String(goal) : "");
  const inputRef = useRef<HTMLInputElement>(null);
  const ratio = goal > 0 ? Math.min(value / goal, 1) : 0;
  const reached = goal > 0 && value >= goal;
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (!reached) return;
    const key = `objectif-fete-${new Date().toDateString()}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      /* ignoré */
    }
    setCelebrate(true);
    navigator.vibrate?.([40, 60, 40]);
    const t = window.setTimeout(() => setCelebrate(false), 1400);
    return () => window.clearTimeout(t);
  }, [reached]);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const save = () => {
    const n = parseDecimal(draft);
    onGoalChange(n && n > 0 ? n : 0);
    setEditing(false);
  };

  const R = 44;
  const C = 2 * Math.PI * R;

  return (
    <div className="flex items-center gap-4">
      <div className="relative size-[108px] shrink-0">
        {celebrate && <Burst count={24} />}
        <svg viewBox="0 0 108 108" className="size-full -rotate-90">
          <circle cx="54" cy="54" r={R} fill="none" stroke="var(--surface-muted)" strokeWidth="10" />
          <motion.circle
            cx="54"
            cy="54"
            r={R}
            fill="none"
            stroke={reached ? "var(--stock)" : "var(--accent)"}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={C}
            initial={{ strokeDashoffset: C }}
            animate={{ strokeDashoffset: C * (1 - ratio) }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          {goal > 0 ? (
            <div>
              <p className="num text-xl font-semibold leading-none">{Math.round((value / goal) * 100)} %</p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-subtle-foreground">objectif</p>
            </div>
          ) : (
            <Target className="size-6 text-subtle-foreground" />
          )}
        </div>
      </div>

      <div className="min-w-0">
        <AnimatePresence mode="wait" initial={false}>
          {editing ? (
            <motion.form
              key="edit"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
              className="flex items-center gap-1.5"
            >
              <input
                ref={inputRef}
                inputMode="numeric"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={save}
                placeholder="100000"
                className="num h-9 w-28 rounded-lg border border-border bg-surface px-2 text-sm focus:border-accent focus:outline-none"
              />
              <span className="text-xs text-subtle-foreground">{CURRENCY_SYMBOL}</span>
            </motion.form>
          ) : (
            <motion.div key="view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {goal > 0 ? (
                <>
                  <p className="text-xs text-muted-foreground">Objectif du jour</p>
                  <p className="num text-sm font-semibold">{formatMoney(goal)}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {reached ? "Atteint, bravo !" : <>Reste <span className="num">{formatMoney(goal - value)}</span></>}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Fixez un objectif pour la journée</p>
              )}
              <button
                type="button"
                onClick={() => {
                  setDraft(goal ? String(goal) : "");
                  setEditing(true);
                }}
                className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                <Pencil className="size-3" />
                {goal > 0 ? "Modifier" : "Définir"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
