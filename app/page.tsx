"use client";

import { useEffect, useState } from "react";
import KpiCard from "@/components/KpiCard";
import CategoryChart from "@/components/CategoryChart";
import TrendChart from "@/components/TrendChart";
import { Loading, ErrorBox } from "@/components/States";
import {
  getCategorySlices,
  getTransactions,
  getRecurringRules,
  getPaidRuleIds,
  getInstallments,
  getPaidInstallmentIds,
  getBudgets,
  getCategories,
} from "@/lib/data";
import {
  monthlyTotals,
  expenseByCategory,
  monthlyTrend,
  installmentStatus,
  currentYM,
  BRL,
} from "@/lib/finance";
import type {
  CategorySlice, Transaction, RecurringRule, Installment, Budget, Category,
} from "@/lib/types";

type Alert = { tone: "critical" | "warn"; text: string };

export default function Dashboard() {
  const [d, setD] = useState<{
    slices: CategorySlice[];
    transactions: Transaction[];
    rules: RecurringRule[];
    paidRuleIds: Set<string>;
    installments: Installment[];
    paidInstallmentIds: Set<string>;
    budgets: Budget[];
    categories: Category[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [
          slices, transactions, rules, paidRuleIds,
          installments, paidInstallmentIds, budgets, categories,
        ] = await Promise.all([
          getCategorySlices(),
          getTransactions(),
          getRecurringRules(),
          getPaidRuleIds(),
          getInstallments(),
          getPaidInstallmentIds(),
          getBudgets(),
          getCategories(),
        ]);
        setD({ slices, transactions, rules, paidRuleIds, installments, paidInstallmentIds, budgets, categories });
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, []);

  if (error) return <ErrorBox message={error} />;
  if (!d) return <Loading />;

  const ym = currentYM();
  const monthTx = d.transactions.filter((t) => t.date.startsWith(ym));
  const { income, expense, balance } = monthlyTotals(monthTx);

  // Sobra do mês = saldo do mês − obrigações que ainda faltam pagar.
  const fixasUnpaid = d.rules
    .filter((r) => r.type === "expense" && !d.paidRuleIds.has(r.id))
    .reduce((a, r) => a + r.amount, 0);
  const instUnpaid = d.installments
    .filter((i) => installmentStatus(i, ym).activeThisMonth && !d.paidInstallmentIds.has(i.id))
    .reduce((a, i) => a + i.amount, 0);
  const sobra = balance - fixasUnpaid - instUnpaid;

  // Alertas
  const catName = (id: string) => d.categories.find((c) => c.id === id)?.name ?? "—";
  const spent = expenseByCategory(d.transactions, ym);
  const today = new Date().getDate();
  const alerts: Alert[] = [];
  for (const b of d.budgets) {
    const g = spent.get(b.categoryId) ?? 0;
    if (b.monthlyLimit > 0 && g > b.monthlyLimit) {
      alerts.push({ tone: "critical", text: `${catName(b.categoryId)}: gastou ${BRL.format(g)} de ${BRL.format(b.monthlyLimit)} (estourou)` });
    }
  }
  for (const r of d.rules) {
    if (r.type === "expense" && !d.paidRuleIds.has(r.id) && r.dayOfMonth >= today && r.dayOfMonth <= today + 5) {
      alerts.push({ tone: "warn", text: `${r.description} vence dia ${r.dayOfMonth} — ${BRL.format(r.amount)}` });
    }
  }
  if (sobra < 0) {
    alerts.push({ tone: "warn", text: `Suas obrigações do mês passam ${BRL.format(-sobra)} do saldo atual` });
  }

  const trend = monthlyTrend(d.transactions, 6);
  const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date());

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 flex flex-wrap items-center gap-4">
        <h1 className="inline-block border-2 border-border-strong bg-accent px-3 py-1.5 text-2xl font-black uppercase tracking-tight text-accent-ink shadow-brutal-sm">
          Dashboard
        </h1>
        <span className="nb-sticker bg-surface-2 px-2.5 py-1 text-xs font-black uppercase tracking-wide text-ink">
          {monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}
        </span>
        <span className="ml-auto select-none text-2xl font-black text-accent">✳</span>
      </header>

      {alerts.length > 0 && (
        <section className="mb-6 flex flex-col gap-2">
          {alerts.map((a, i) => (
            <div
              key={i}
              className={`border-2 px-3 py-2 text-xs font-bold ${
                a.tone === "critical"
                  ? "border-critical bg-critical/10 text-critical"
                  : "border-border-strong bg-surface-2 text-ink-2"
              }`}
            >
              {a.tone === "critical" ? "⚠ " : "• "}
              {a.text}
            </div>
          ))}
        </section>
      )}

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Receitas" value={BRL.format(income)} tone="good" />
        <KpiCard label="Despesas" value={BRL.format(expense)} tone="critical" />
        <KpiCard label="Saldo" value={BRL.format(balance)} tone={balance >= 0 ? "good" : "critical"} />
        <KpiCard
          label="Sobra do mês"
          value={BRL.format(sobra)}
          tone={sobra >= 0 ? "good" : "critical"}
          hint="após fixas e parcelas"
        />
      </section>

      <div className="mb-6">
        {d.slices.length > 0 ? (
          <CategoryChart data={d.slices} />
        ) : (
          <div className="nb-card p-8 text-center text-sm font-semibold text-muted">
            Sem despesas neste mês ainda. Conecte uma conta ou aguarde o próximo sync.
          </div>
        )}
      </div>

      <TrendChart data={trend} />
    </div>
  );
}
