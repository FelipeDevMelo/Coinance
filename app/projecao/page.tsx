"use client";

import { useCallback, useEffect, useState } from "react";
import CashflowChart from "@/components/CashflowChart";
import { Loading, ErrorBox } from "@/components/States";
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

export default function Projecao() {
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
  const competenceLabel = new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(now);

  // Projeção = fixas (da view) + parcelas que ainda faltam.
  const points = mergeInstallments(data.points, data.installments);

  // Compromisso do mês = fixas + parcela do mês (o "saldo fixo" sozinho é só das fixas).
  const fx = fixedMonthlyLoad(data.rules);
  const parcelasMes = data.installments
    .filter((i) => installmentStatus(i, competenceYM).activeThisMonth)
    .reduce((a, i) => a + i.amount, 0);
  const compromissoLiquido = fx.net - parcelasMes;

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 flex flex-wrap items-center gap-4">
        <h1 className="inline-block border-2 border-border-strong bg-accent px-3 py-1.5 text-2xl font-black uppercase tracking-tight text-accent-ink shadow-brutal-sm">
          Projeção
        </h1>
        <p className="max-w-xs text-xs font-bold uppercase tracking-[0.15em] text-muted">
          Próximos meses — despesas e receitas fixas + parcelas a vencer
        </p>
        <span className="ml-auto select-none text-2xl font-black text-accent">✳</span>
      </header>

      <div className="mb-6">
        <CashflowChart data={points} />
      </div>

      {/* Compromisso do mês: fixas + parcela do mês juntas */}
      <section className="nb-card mb-6 p-5">
        <h2 className="mb-3 text-xs font-black uppercase tracking-wide text-muted">
          Compromisso de {competenceLabel} (fixas + parcelas)
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <div className="border-2 border-hairline p-3">
            <div className="text-[10px] font-bold uppercase tracking-wide text-muted">Receita fixa</div>
            <div className="mt-1 text-lg font-black tnum text-good">+{BRL.format(fx.income)}</div>
          </div>
          <div className="border-2 border-hairline p-3">
            <div className="text-[10px] font-bold uppercase tracking-wide text-muted">Despesas fixas</div>
            <div className="mt-1 text-lg font-black tnum text-ink">−{BRL.format(fx.expense)}</div>
          </div>
          <div className="border-2 border-hairline p-3">
            <div className="text-[10px] font-bold uppercase tracking-wide text-muted">Parcelas do mês</div>
            <div className="mt-1 text-lg font-black tnum text-ink">−{BRL.format(parcelasMes)}</div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="border-2 border-border-strong bg-surface-2 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wide text-muted">
              Total de saídas <span className="normal-case">(fixas + parcelas)</span>
            </div>
            <div className="mt-1 text-xl font-black tnum text-critical">
              −{BRL.format(fx.expense + parcelasMes)}
            </div>
          </div>
          <div className="border-2 border-border-strong bg-surface-2 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wide text-muted">Sobra líquida</div>
            <div
              className={`mt-1 text-xl font-black tnum ${
                compromissoLiquido >= 0 ? "text-good" : "text-critical"
              }`}
            >
              {BRL.format(compromissoLiquido)}
            </div>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-muted">
          Total de saídas = despesas fixas + parcelas ativas em {competenceLabel}.
          Sobra líquida = receita fixa − total de saídas. O “saldo fixo” do card
          abaixo é só das fixas (sem parcelas).
        </p>
      </section>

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
  );
}
