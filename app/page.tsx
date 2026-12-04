"use client";

import { useEffect, useState } from "react";
import KpiCard from "@/components/KpiCard";
import CategoryChart from "@/components/CategoryChart";
import TrendChart from "@/components/TrendChart";
import PageHeader from "@/components/PageHeader";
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
import { locale, tr } from "@/lib/i18n";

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

  // Left over = month balance − obligations still to be paid.
  const recurringUnpaid = d.rules
    .filter((r) => r.type === "expense" && !d.paidRuleIds.has(r.id))
    .reduce((a, r) => a + r.amount, 0);
  const instUnpaid = d.installments
    .filter((i) => installmentStatus(i, ym).activeThisMonth && !d.paidInstallmentIds.has(i.id))
    .reduce((a, i) => a + i.amount, 0);
  const leftover = balance - recurringUnpaid - instUnpaid;

  // Alerts
  const catName = (id: string) => d.categories.find((c) => c.id === id)?.name ?? "—";
  const spent = expenseByCategory(d.transactions, ym);
  const today = new Date().getDate();
  const alerts: Alert[] = [];
  for (const b of d.budgets) {
    const g = spent.get(b.categoryId) ?? 0;
    if (b.monthlyLimit > 0 && g > b.monthlyLimit) {
      alerts.push({ tone: "critical", text: tr(`${catName(b.categoryId)}: spent ${BRL.format(g)} of ${BRL.format(b.monthlyLimit)} (over budget)`, `${catName(b.categoryId)}: gastou ${BRL.format(g)} de ${BRL.format(b.monthlyLimit)} (orçamento estourado)`) });
    }
  }
  for (const r of d.rules) {
    if (r.type === "expense" && !d.paidRuleIds.has(r.id) && r.dayOfMonth >= today && r.dayOfMonth <= today + 5) {
      alerts.push({ tone: "warn", text: tr(`${r.description} due on day ${r.dayOfMonth} — ${BRL.format(r.amount)}`, `${r.description} vence dia ${r.dayOfMonth} — ${BRL.format(r.amount)}`) });
    }
  }
  if (leftover < 0) {
    alerts.push({ tone: "warn", text: tr(`Your obligations this month exceed your current balance by ${BRL.format(-leftover)}`, `Seus compromissos do mês passam o saldo atual em ${BRL.format(-leftover)}`) });
  }

  const trend = monthlyTrend(d.transactions, 6);
  const monthLabel = new Intl.DateTimeFormat(locale(), { month: "long", year: "numeric" }).format(new Date());

  return (
    <div>
      <PageHeader
        title={tr("Dashboard", "Painel")}
        subtitle={monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}
      />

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
        <KpiCard label={tr("Income", "Receitas")} value={BRL.format(income)} tone="good" />
        <KpiCard label={tr("Expenses", "Despesas")} value={BRL.format(expense)} tone="critical" />
        <KpiCard label={tr("Balance", "Saldo")} value={BRL.format(balance)} tone={balance >= 0 ? "good" : "critical"} />
        <KpiCard
          label={tr("Left this month", "Sobra do mês")}
          value={BRL.format(leftover)}
          tone={leftover >= 0 ? "good" : "critical"}
          hint={tr("after recurring bills and installments", "após fixas e parcelas")}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
      <div>
        {d.slices.length > 0 ? (
          <CategoryChart data={d.slices} />
        ) : (
          <div className="nb-card p-8 text-center text-sm font-semibold text-muted">
            {tr("No expenses this month yet. Add a transaction to see where your money goes.", "Nenhuma despesa neste mês. Adicione uma transação para ver para onde vai seu dinheiro.")}
          </div>
        )}
      </div>

      <TrendChart data={trend} />
      </div>
    </div>
  );
}
