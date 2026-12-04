"use client";

import { useEffect, useMemo, useState } from "react";
import { Loading, ErrorBox } from "@/components/States";
import PageHeader from "@/components/PageHeader";
import ConnectAccountButton from "@/components/ConnectAccountButton";
import SyncNowButton from "@/components/SyncNowButton";
import TransactionForm from "@/components/TransactionForm";
import { usePluggyAccess } from "@/lib/usePluggyAccess";
import {
  getTransactions,
  getCategories,
  getAccounts,
  updateTransactionCategory,
  setTransactionTransfer,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from "@/lib/data";
import { BRL } from "@/lib/finance";
import type { Transaction, Category, Account } from "@/lib/types";
import { locale, monthShort, tr } from "@/lib/i18n";

// "2026-07" → "Jul 2026"
function ymLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return `${monthShort(m - 1)} ${y}`;
}

// "2026-07-04" → "Jul 4, 2026"
function dateLabel(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
}

export default function Transactions() {
  const [data, setData] = useState<{
    transactions: Transaction[];
    categories: Category[];
    accounts: Account[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  // filters
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [acc, setAcc] = useState("");
  const [month, setMonth] = useState("");

  // manual entry: "new" = adding, a transaction = editing it
  const [editing, setEditing] = useState<Transaction | "new" | null>(null);
  const bankSync = usePluggyAccess();

  useEffect(() => {
    (async () => {
      try {
        const [transactions, categories, accounts] = await Promise.all([
          getTransactions(),
          getCategories(),
          getAccounts(),
        ]);
        setData({ transactions, categories, accounts });
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, [reload]);

  const months = useMemo(
    () =>
      data
        ? [...new Set(data.transactions.map((t) => t.date.slice(0, 7)))].sort().reverse()
        : [],
    [data]
  );

  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading />;

  const catName = (id: string) => data.categories.find((c) => c.id === id)?.name ?? "—";
  const accName = (id: string) => data.accounts.find((a) => a.id === id)?.name ?? "—";

  async function recategorize(txId: string, categoryId: string) {
    try {
      await updateTransactionCategory(txId, categoryId || null);
      setReload((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function toggleTransfer(txId: string, val: boolean) {
    try {
      await setTransactionTransfer(txId, val);
      setReload((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function remove(t: Transaction) {
    if (!window.confirm(tr(`Delete "${t.description}"? This can't be undone.`, `Excluir "${t.description}"? Não dá para desfazer.`))) return;
    try {
      await deleteTransaction(t.id);
      setReload((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  const rows = data.transactions.filter(
    (t) =>
      (!q || t.description.toLowerCase().includes(q.toLowerCase())) &&
      (!cat || t.categoryId === cat) &&
      (!acc || t.accountId === acc) &&
      (!month || t.date.startsWith(month))
  );

  // Filter summary — transfers are excluded from the totals.
  const real = rows.filter((t) => !t.isTransfer);
  const inc = real.filter((t) => t.type === "income").reduce((a, t) => a + t.amount, 0);
  const exp = real.filter((t) => t.type === "expense").reduce((a, t) => a + t.amount, 0);

  const clearFilters = () => {
    setQ("");
    setCat("");
    setAcc("");
    setMonth("");
  };
  const hasFilter = q || cat || acc || month;

  return (
    <div>
      <PageHeader
        title={tr("Transactions", "Transações")}
        subtitle={bankSync ? tr("Bank statement and manual entries", "Extrato do banco e lançamentos manuais") : tr("Your income and expenses", "Suas receitas e despesas")}
      />
      <div className="mb-5 flex flex-wrap items-start gap-2">
        <button onClick={() => setEditing("new")} className="nb-btn nb-btn-primary px-4 py-2 text-sm">
          {tr("+ Add transaction", "+ Adicionar transação")}
        </button>
        {bankSync && (
          <>
            <SyncNowButton onSynced={() => setReload((n) => n + 1)} />
            <ConnectAccountButton onConnected={() => setReload((n) => n + 1)} />
          </>
        )}
      </div>

      {editing && (
        <TransactionForm
          key={editing === "new" ? "new" : editing.id}
          initial={editing === "new" ? null : editing}
          categories={data.categories}
          onCancel={() => setEditing(null)}
          onSave={async (input) => {
            if (editing === "new") await createTransaction(input);
            else await updateTransaction(editing.id, input);
            setEditing(null);
            setReload((n) => n + 1);
          }}
        />
      )}

      {/* Filters */}
      <section className="nb-card mb-4 p-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={tr("Search description…", "Buscar descrição…")}
          className="nb-input mb-2 w-full px-3 py-2 text-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="nb-input min-w-[7rem] flex-1 px-2 py-2 text-sm">
            <option value="">{tr("All months", "Todos os meses")}</option>
            {months.map((m) => (
              <option key={m} value={m}>{ymLabel(m)}</option>
            ))}
          </select>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="nb-input min-w-[7rem] flex-1 px-2 py-2 text-sm">
            <option value="">{tr("All categories", "Todas as categorias")}</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select value={acc} onChange={(e) => setAcc(e.target.value)} className="nb-input min-w-[7rem] flex-1 px-2 py-2 text-sm">
            <option value="">{tr("All accounts", "Todas as contas")}</option>
            {data.accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          {hasFilter && (
            <button onClick={clearFilters} className="nb-btn nb-btn-ghost px-3 py-2 text-xs">
              {tr("Clear", "Limpar")}
            </button>
          )}
        </div>
      </section>

      {/* Filter summary */}
      <section className="mb-4 flex flex-wrap gap-2 text-xs font-bold uppercase tracking-wide">
        <span className="nb-chip bg-surface-2 px-2 py-1 text-muted">{real.length} {tr("transaction(s)", "transação(ões)")}</span>
        <span className="nb-chip bg-surface-2 px-2 py-1 text-good">+ {BRL.format(inc)}</span>
        <span className="nb-chip bg-surface-2 px-2 py-1 text-critical">− {BRL.format(exp)}</span>
        <span className="nb-chip bg-surface-2 px-2 py-1 text-ink">{tr("balance", "saldo")} {BRL.format(inc - exp)}</span>
      </section>

      {rows.length === 0 ? (
        <section className="nb-card p-5">
          <p className="py-6 text-center text-sm font-semibold text-muted">
            {data.transactions.length === 0
              ? tr("No transactions yet. Use “+ Add transaction” to record your first one.", "Nenhuma transação ainda. Use “+ Adicionar transação” para lançar a primeira.")
              : tr("No transactions match the filters.", "Nenhuma transação com esses filtros.")}
          </p>
        </section>
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2">
          {rows.map((t) => (
            <li
              key={t.id}
              className={`nb-card p-3.5 ${t.isTransfer ? "opacity-55" : ""}`}
            >
              {/* Row 1: description + amount */}
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0 flex-1 break-words text-sm font-bold text-ink">
                  {t.description}
                </span>
                <span
                  className={`shrink-0 tnum text-base font-black ${
                    t.isTransfer
                      ? "text-muted"
                      : t.type === "income"
                      ? "text-good"
                      : "text-ink"
                  }`}
                >
                  {t.type === "income" ? "+" : "−"}
                  {BRL.format(t.amount)}
                </span>
              </div>

              {/* Row 2: date · account */}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold uppercase tracking-wide text-muted">
                <span className="tnum">{dateLabel(t.date)}</span>
                <span>·</span>
                <span>{accName(t.accountId)}</span>
              </div>

              {/* Row 3: category + transfer */}
              <div className="mt-2.5 flex items-center gap-2">
                <select
                  value={t.categoryId ?? ""}
                  onChange={(e) => recategorize(t.id, e.target.value)}
                  className="nb-input min-w-0 flex-1 px-2 py-2 text-xs text-ink-2"
                >
                  <option value="">{tr("— uncategorized —", "— sem categoria —")}</option>
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <label className="flex shrink-0 items-center gap-1.5 border-2 border-hairline px-2.5 py-2 text-[10px] font-bold uppercase tracking-wide text-muted">
                  <input
                    type="checkbox"
                    checked={t.isTransfer}
                    onChange={(e) => toggleTransfer(t.id, e.target.checked)}
                    className="h-4 w-4 cursor-pointer accent-[var(--accent)]"
                  />
                  {tr("Transfer", "Transferência")}
                </label>
              </div>

              {t.isManual && (
                <div className="mt-2 flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setEditing(t);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="nb-btn nb-btn-ghost px-2.5 py-1 text-[11px]"
                  >
                    {tr("Edit", "Editar")}
                  </button>
                  <button onClick={() => remove(t)} className="nb-btn nb-btn-ghost px-2.5 py-1 text-[11px] text-critical">
                    {tr("Delete", "Excluir")}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
