"use client";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import type { TrendPoint } from "@/lib/finance";
import { BRL } from "@/lib/finance";
import { useColors } from "@/lib/useColors";

// Income vs expenses for the last months — shows the direction (worsening/improving).
export default function TrendChart({ data }: { data: TrendPoint[] }) {
  const colors = useColors();

  return (
    <div className="nb-card nb-pop p-5">
      <div className="mb-4">
        <h2 className="nb-mark text-base font-black uppercase tracking-tight text-ink">
          Trend (last months)
        </h2>
        <p className="ml-[1.4rem] text-[11px] font-bold uppercase tracking-[0.15em] text-muted">
          Income vs expenses per month
        </p>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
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
            <Tooltip
              cursor={{ fill: "var(--gridline)", opacity: 0.3 }}
              formatter={(v: number, name) => [BRL.format(v), name === "income" ? "Income" : "Expenses"]}
              labelFormatter={(l) => `Month: ${l}`}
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
            <Legend
              formatter={(v) => (v === "income" ? "Income" : "Expenses")}
              wrapperStyle={{ fontSize: 11, textTransform: "uppercase", fontWeight: 700 }}
            />
            <Bar dataKey="income" fill={colors["--good"]} stroke="var(--border-strong)" strokeWidth={2} maxBarSize={28} />
            <Bar dataKey="expense" fill={colors["--critical"]} stroke="var(--border-strong)" strokeWidth={2} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
