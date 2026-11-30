"use client";

import { useCallback, useEffect, useState } from "react";
import CashflowChart from "@/components/CashflowChart";
import { Loading, ErrorBox } from "@/components/States";
import PageHeader from "@/components/PageHeader";
import RecurringRulesManager from "@/components/RecurringRulesManager";
import InstallmentsManager from "@/components/InstallmentsManager";
import {
  getProjection,
  getRecurringRules,
  getCategories,
  getPaidRuleIds,
  getInstallments,
  getPaidInstallmentIds,
  getGoals,
} from "@/lib/data";
import { mergeInstallments, fixedMonthlyLoad, installmentStatus, BRL } from "@/lib/finance";
import type {
  MonthPoint,
  RecurringRule,
  Category,
  Installment,
  Goal,
} from "@/lib/types";

export default function Forecast() {
  const [data, setData] = useState<{
    points: MonthPoint[];
    rules: RecurringRule[];
    categories: Category[];
    paidIds: Set<string>;
    installments: Installment[];
    paidInstallmentIds: Set<string>;
    goals: Goal[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [points, rules, categories, paidIds, installments, paidInstallmentIds, goals] =
        await Promise.all([
          getProjection(),
          getRecurringRules(),
          getCategories(),
          getPaidRuleIds(),
          getInstallments(),
          getPaidInstallmentIds(),
          getGoals(),
        ]);
      setData({ points, rules, categories, paidIds, installments, paidInstallmentIds, goals });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading />;

  const now = new Date();
  const competenceYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const competenceLabel = new Intl.DateTimeFormat("en-US", { month: "long" }).format(now);

  // Forecast = recurring rules (from the view) + installments still to come.
  const points = mergeInstallments(data.points, data.installments);

  // Monthly commitment = recurring rules + this month's installments (the "fixed net" alone only covers recurring rules).
  const fx = fixedMonthlyLoad(data.rules);
  const installmentsMonth = data.installments
    .filter((i) => installmentStatus(i, competenceYM).activeThisMonth)
    .reduce((a, i) => a + i.amount, 0);
  const netCommitment = fx.net - installmentsMonth;

  return (
    <div>
      <PageHeader
        title="Forecast"
        subtitle="Upcoming months — recurring income and expenses + installments due"
      />

      <div className="mb-6">
        <CashflowChart data={points} />
      </div>

      {/* Monthly commitment: recurring rules + this month's installments together */}
      <section className="nb-card mb-6 p-5">
        <h2 className="mb-3 text-xs font-black uppercase tracking-wide text-muted">
          {competenceLabel} commitments (recurring + installments)
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="border-2 border-hairline p-3">
            <div className="text-[10px] font-bold uppercase tracking-wide text-muted">Recurring income</div>
            <div className="mt-1 text-lg font-black tnum text-good">+{BRL.format(fx.income)}</div>
          </div>
          <div className="border-2 border-hairline p-3">
            <div className="text-[10px] font-bold uppercase tracking-wide text-muted">Recurring expenses</div>
            <div className="mt-1 text-lg font-black tnum text-ink">−{BRL.format(fx.expense)}</div>
          </div>
          <div className="border-2 border-hairline p-3">
            <div className="text-[10px] font-bold uppercase tracking-wide text-muted">This month's installments</div>
            <div className="mt-1 text-lg font-black tnum text-ink">−{BRL.format(installmentsMonth)}</div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="border-2 border-border-strong bg-surface-2 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wide text-muted">
              Total outflow <span className="normal-case">(recurring + installments)</span>
            </div>
            <div className="mt-1 text-xl font-black tnum text-critical">
              −{BRL.format(fx.expense + installmentsMonth)}
            </div>
          </div>
          <div className="border-2 border-border-strong bg-surface-2 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wide text-muted">Net left over</div>
            <div
              className={`mt-1 text-xl font-black tnum ${
                netCommitment >= 0 ? "text-good" : "text-critical"
              }`}
            >
              {BRL.format(netCommitment)}
            </div>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-muted">
          Total outflow = recurring expenses + installments active in {competenceLabel}.
          Net left over = recurring income − total outflow. The “fixed net” on the
          card below only covers recurring rules (no installments).
        </p>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-2">
      <RecurringRulesManager
        rules={data.rules}
        categories={data.categories}
        goals={data.goals}
        paidIds={data.paidIds}
        competenceLabel={competenceLabel}
        onChanged={load}
      />

      <InstallmentsManager
        installments={data.installments}
        categories={data.categories}
        paidIds={data.paidInstallmentIds}
        competenceYM={competenceYM}
        competenceLabel={competenceLabel}
        onChanged={load}
      />
      </div>
    </div>
  );
}
