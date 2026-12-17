import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/utils";
import type { SalesPoint } from "@/lib/stats";

/** Chiffre d'affaires par jour / semaine / mois : une seule série, une seule couleur. */
export function SalesChart({ data, loading }: { data: SalesPoint[]; loading: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  if (loading) return <Skeleton className="h-64 w-full rounded-lg" />;
  const total = data.reduce((s, p) => s + p.ca, 0);
  const tickInterval = data.length > 14 ? Math.ceil(data.length / 7) - 1 : 0;

  return (
    <div className="h-64 w-full" role="img" aria-label={`Ventes sur la période : ${formatMoney(total)}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
          barCategoryGap="22%"
          onMouseLeave={() => setHover(null)}
        >
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval={tickInterval}
            tick={{ fill: "var(--subtle-foreground)", fontSize: 11 }}
            dy={6}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={78}
            tick={{ fill: "var(--subtle-foreground)", fontSize: 11 }}
            tickFormatter={(v: number) => formatMoney(v, true)}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: "var(--surface-muted)", radius: 4 }}
            content={({ active, payload, label }) => {
              const p = payload?.[0]?.payload as SalesPoint | undefined;
              if (!active || !p) return null;
              return (
                <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-[0_8px_24px_-12px_rgb(0_0_0/0.3)]">
                  <p className="text-muted-foreground">{label}</p>
                  <p className="num mt-0.5 text-sm font-semibold">{formatMoney(p.ca)}</p>
                  <p className="num text-muted-foreground">
                    {p.unites} article{p.unites > 1 ? "s" : ""}
                  </p>
                </div>
              );
            }}
          />
          <Bar
            dataKey="ca"
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
            animationDuration={900}
            animationEasing="ease-out"
            onMouseEnter={(_, i) => setHover(i)}
          >
            {data.map((p, i) => {
              const focused = hover === null || hover === i;
              return (
                <Cell
                  key={p.key}
                  fill="var(--accent)"
                  fillOpacity={focused ? 1 : 0.42}
                  style={{ transition: "fill-opacity 150ms" }}
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
