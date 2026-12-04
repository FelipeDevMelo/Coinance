"use client";

import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid,
  ReferenceLine, Tooltip, ResponsiveContainer,
} from "recharts";
import type { MonthPoint } from "@/lib/types";
import { BRL } from "@/lib/finance";
import { useColors } from "@/lib/useColors";
import { tr } from "@/lib/i18n";

// Cash flow: realized month + forecast from recurring rules.
// Future months use a lighter color (semantic "forecast" hatching).
export default function CashflowChart({ data }: { data: MonthPoint[] }) {
  const colors = useColors();
  const rows = data.map((d) => ({ ...d, net: d.realized + d.projected }));

  return (
    <div className="nb-card nb-pop p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="nb-mark text-base font-black uppercase tracking-tight text-ink">
            {tr("Projected cash flow", "Fluxo de caixa projetado")}
          </h2>
          <p className="ml-[1.4rem] text-[11px] font-bold uppercase tracking-[0.15em] text-muted">
            {tr("Net of each month (income − expenses) · not cumulative", "Líquido de cada mês (receitas − despesas) · não acumulado")}
          </p>
        </div>
        <div className="flex items-center gap-4 text-[11px] font-bold uppercase tracking-wide text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 border-2 border-border-strong" style={{ background: colors["--series-1"] }} />
            {tr("Realized", "Realizado")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 border-2 border-border-strong opacity-40" style={{ background: colors["--series-1"] }} />
            {tr("Forecast (recurring)", "Previsto (fixas)")}
          </span>
        </div>
      </div>

      <div className="h-64 w-full lg:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
            <CartesianGrid vertical={false} stroke={colors["--gridline"]} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: colors["--text-muted"] }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => `${v / 1000}k`}
              tick={{ fontSize: 12, fill: colors["--text-muted"] }}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <ReferenceLine y={0} stroke={colors["--text-muted"]} />
            <Tooltip
              cursor={{ fill: "var(--gridline)", opacity: 0.3 }}
              formatter={(v: number) => [BRL.format(v), tr("Month net", "Líquido do mês")]}
              labelFormatter={(l, payload) => {
                const p =
                  Array.isArray(payload) && payload.length
                    ? (payload[0].payload as MonthPoint)
                    : null;
                const suffix = p ? (p.isFuture ? tr(" · forecast", " · previsto") : tr(" · realized", " · realizado")) : "";
                return `${l}${suffix}`;
              }}
              contentStyle={{
                background: "var(--surface-2)",
                border: "2px solid var(--border-strong)",
                borderRadius: 0,
                boxShadow: "4px 4px 0 0 var(--shadow)",
                fontSize: 12,
                fontWeight: 700,
                color: "var(--text-primary)",
              }}
            />
            <Bar dataKey="net" radius={[0, 0, 0, 0]} maxBarSize={48} stroke="var(--border-strong)" strokeWidth={2}>
              {rows.map((r) => (
                <Cell
                  key={r.month}
                  fill={colors["--series-1"]}
                  fillOpacity={r.isFuture ? 0.4 : 1}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
