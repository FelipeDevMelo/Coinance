"use client";

import { useCallback, useEffect, useState } from "react";
import { Loading, ErrorBox } from "@/components/States";
import PageHeader from "@/components/PageHeader";
import { getCategories, getTransactions, getBudgets, upsertBudget, deleteBudget } from "@/lib/data";
import { expenseByCategory, currentYM, BRL } from "@/lib/finance";
import type { Category, Transaction, Budget } from "@/lib/types";
import { locale, parseAmount, tr } from "@/lib/i18n";

export default function BudgetPage() {
  const [data, setData] = useState<{
    categories: Category[];
    transactions: Transaction[];
    budgets: Budget[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const [categories, transactions, budgets] = await Promise.all([
        getCategories(),
        getTransactions(),
        getBudgets(),
      ]);
      setData({ categories, transactions, budgets });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading />;

  const spent = expenseByCategory(data.transactions, currentYM());
  const budgetByCat = new Map(data.budgets.map((b) => [b.categoryId, b]));
  const monthLabel = new Intl.DateTimeFormat(locale(), { month: "long", year: "numeric" }).format(new Date());

  async function save(categoryId: string) {
    const raw = drafts[categoryId];
    const val = parseAmount(raw ?? "");
    if (!(val >= 0)) return setErr(tr("Invalid amount.", "Valor inválido."));
    setBusy(true);
    setErr(null);
    try {
      await upsertBudget(categoryId, val);
      setDrafts((d) => ({ ...d, [categoryId]: "" }));
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function clear(b: Budget) {
    setBusy(true);
    try {
      await deleteBudget(b.id);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title={tr("Budget", "Orçamento")} subtitle={tr(`Monthly cap per category · ${monthLabel}`, `Teto mensal por categoria · ${monthLabel}`)} />

      {err && (
        <p className="mb-4 border-2 border-critical bg-critical/10 px-2 py-1 text-xs font-bold text-critical">
          {err}
        </p>
      )}

      <section className="nb-card p-5">
        {data.categories.length === 0 ? (
          <p className="py-6 text-center text-sm font-semibold text-muted">
            {tr("Create categories first (Categories tab).", "Crie categorias primeiro (aba Categorias).")}
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {data.categories.map((c) => {
              const b = budgetByCat.get(c.id);
              const spentAmt = spent.get(c.id) ?? 0;
              const limit = b?.monthlyLimit ?? 0;
              const pct = limit > 0 ? Math.min((spentAmt / limit) * 100, 100) : 0;
              const over = limit > 0 && spentAmt > limit;
              return (
                <div key={c.id} className="border-2 border-hairline p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-4 w-4 border-2 border-border-strong"
                        style={{ background: `var(${c.seriesVar})` }}
                      />
                      <span className="font-bold text-ink">{c.name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      {b ? (
                        <span className={`tnum font-bold ${over ? "text-critical" : "text-ink-2"}`}>
                          {BRL.format(spentAmt)} / {BRL.format(limit)}
                        </span>
                      ) : (
                        <span className="tnum text-muted">{tr("spent:", "gasto:")} {BRL.format(spentAmt)}</span>
                      )}
                    </div>
                  </div>

                  {b && (
                    <div className="mb-2 h-3 w-full border-2 border-border-strong bg-surface-2">
                      <div
                        className="h-full"
                        style={{
                          width: `${pct}%`,
                          background: over ? "var(--critical)" : "var(--good)",
                        }}
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      value={drafts[c.id] ?? ""}
                      onChange={(e) => setDrafts((d) => ({ ...d, [c.id]: e.target.value }))}
                      inputMode="decimal"
                      placeholder={b ? `${tr("change", "alterar")} (${BRL.format(limit)})` : tr("set cap", "definir teto")}
                      className="nb-input w-40 px-3 py-1.5 text-sm tnum"
                    />
                    <button
                      onClick={() => save(c.id)}
                      disabled={busy}
                      className="nb-btn nb-btn-primary px-3 py-1.5 text-xs"
                    >
                      {tr("Save", "Salvar")}
                    </button>
                    {b && (
                      <button
                        onClick={() => clear(b)}
                        disabled={busy}
                        className="nb-btn nb-btn-ghost px-3 py-1.5 text-xs text-critical"
                      >
                        {tr("Remove cap", "Remover teto")}
                      </button>
                    )}
                    {over && (
                      <span className="nb-chip bg-critical/10 px-2 py-0.5 text-[10px] text-critical">
                        {tr("over budget", "estourado")}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
