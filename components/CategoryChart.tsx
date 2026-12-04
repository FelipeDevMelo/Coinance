"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import type { CategorySlice } from "@/lib/types";
import { BRL } from "@/lib/finance";
import { useColors } from "@/lib/useColors";
import { locale, tr } from "@/lib/i18n";

// Spending donut by category (identity + share).
// The legend is always present with direct values — identity never relies on color alone.
export default function CategoryChart({ data }: { data: CategorySlice[] }) {
  const colors = useColors();
  const total = data.reduce((a, s) => a + s.total, 0);
  const hex = (v: string) => (colors as Record<string, string>)[v] ?? "#888";

  // Current month (the donut already comes filtered to the current month).
  const monthName = new Intl.DateTimeFormat(locale(), { month: "long" }).format(new Date());
  const monthLabel = monthName.charAt(0).toUpperCase() + monthName.slice(1);

  return (
    <div className="nb-card nb-pop p-5">
      <h2 className="nb-mark text-base font-black uppercase tracking-tight text-ink">
        {tr("Where my money goes", "Para onde vai meu dinheiro")}
      </h2>
      <p className="mb-4 ml-[1.4rem] text-[11px] font-bold uppercase tracking-[0.15em] text-muted">
        {monthLabel} · {tr("by category", "por categoria")}
      </p>

      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative h-52 w-52 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="total"
                nameKey="name"
                innerRadius={58}
                outerRadius={92}
                paddingAngle={0}
                stroke="var(--plane)"
                strokeWidth={3}
              >
                {data.map((s) => (
                  <Cell key={s.categoryId} fill={hex(s.seriesVar)} />
                ))}
              </Pie>
              <Tooltip
                cursor={false}
                formatter={(v: number) => BRL.format(v)}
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
            </PieChart>
          </ResponsiveContainer>
          {/* Hero number in the center */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
              {tr("Total", "Total")}
            </div>
            <div className="text-lg font-black tnum text-ink">{BRL.format(total)}</div>
          </div>
        </div>

        {/* Legend with direct labels */}
        <ul className="flex-1 space-y-2 self-stretch">
          {data.map((s) => {
            const pct = total ? Math.round((s.total / total) * 100) : 0;
            return (
              <li key={s.categoryId} className="flex items-center gap-3 text-sm">
                <span
                  className="h-3.5 w-3.5 shrink-0 border-2 border-border-strong"
                  style={{ background: hex(s.seriesVar) }}
                />
                <span className="flex-1 font-semibold text-ink-2">{s.name}</span>
                <span className="tnum font-bold text-ink">{BRL.format(s.total)}</span>
                <span className="w-9 text-right tnum font-bold text-muted">{pct}%</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
