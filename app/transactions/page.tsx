"use client";

import { useEffect, useMemo, useState } from "react";
import { Loading, ErrorBox } from "@/components/States";
import PageHeader from "@/components/PageHeader";
import ConnectAccountButton from "@/components/ConnectAccountButton";
import SyncNowButton from "@/components/SyncNowButton";
import {
  getTransactions,
  getCategories,
  getAccounts,
  updateTransactionCategory,
  setTransactionTransfer,
} from "@/lib/data";
import { BRL } from "@/lib/finance";
import type { Transaction, Category, Account } from "@/lib/types";

// "2026-07" → "Jul 2026"
function ymLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const n = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${n[m - 1]} ${y}`;
}

// "2026-07-04" → "Jul 4, 2026"
function dateLabel(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const n = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${n[m - 1]} ${d}, ${y}`;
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
      <PageHeader title="Transactions" subtitle="Statement synced via Pluggy" />
      <div className="mb-5 flex flex-wrap items-start gap-2">
        <SyncNowButton onSynced={() => setReload((n) => n + 1)} />
        <ConnectAccountButton onConnected={() => setReload((n) => n + 1)} />
      </div>

      {/* Filters */}
      <section className="nb-card mb-4 p-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search description…"
          className="nb-input mb-2 w-full px-3 py-2 text-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="nb-input min-w-[7rem] flex-1 px-2 py-2 text-sm">
            <option value="">All months</option>
            {months.map((m) => (
              <option key={m} value={m}>{ymLabel(m)}</option>
            ))}
          </select>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="nb-input min-w-[7rem] flex-1 px-2 py-2 text-sm">
            <option value="">All categories</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select value={acc} onChange={(e) => setAcc(e.target.value)} className="nb-input min-w-[7rem] flex-1 px-2 py-2 text-sm">
            <option value="">All accounts</option>
            {data.accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          {hasFilter && (
            <button onClick={clearFilters} className="nb-btn nb-btn-ghost px-3 py-2 text-xs">
              Clear
            </button>
          )}
        </div>
      </section>

      {/* Filter summary */}
      <section className="mb-4 flex flex-wrap gap-2 text-xs font-bold uppercase tracking-wide">
        <span className="nb-chip bg-surface-2 px-2 py-1 text-muted">{real.length} transaction(s)</span>
        <span className="nb-chip bg-surface-2 px-2 py-1 text-good">+ {BRL.format(inc)}</span>
        <span className="nb-chip bg-surface-2 px-2 py-1 text-critical">− {BRL.format(exp)}</span>
        <span className="nb-chip bg-surface-2 px-2 py-1 text-ink">balance {BRL.format(inc - exp)}</span>
      </section>

      {rows.length === 0 ? (
        <section className="nb-card p-5">
          <p className="py-6 text-center text-sm font-semibold text-muted">
            {data.transactions.length === 0
              ? "No transactions yet. Connect an account so the sync can bring in your statement."
              : "No transactions match the filters."}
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
                  <option value="">— uncategorized —</option>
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
                  Transfer
                </label>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
