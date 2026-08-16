"use client";

import { useEffect, useMemo, useState } from "react";
import { Loading, ErrorBox } from "@/components/States";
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

// "2026-07" → "jul/2026"
function ymLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const n = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  return `${n[m - 1]}/${y}`;
}

export default function Transacoes() {
  const [data, setData] = useState<{
    transactions: Transaction[];
    categories: Category[];
    accounts: Account[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  // filtros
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

  // Resumo do filtro — transferências ficam de fora dos totais.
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
    <div className="mx-auto max-w-5xl">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="inline-block border-2 border-border-strong bg-accent px-3 py-1.5 text-2xl font-black uppercase tracking-tight text-accent-ink shadow-brutal-sm">
            Transações
          </h1>
          <p className="mt-3 text-xs font-bold uppercase tracking-[0.15em] text-muted">
            Extrato sincronizado via Pluggy
          </p>
        </div>
        <div className="flex items-start gap-2">
          <SyncNowButton onSynced={() => setReload((n) => n + 1)} />
          <ConnectAccountButton onConnected={() => setReload((n) => n + 1)} />
        </div>
      </header>

      {/* Filtros */}
      <section className="nb-card mb-4 flex flex-wrap items-center gap-2 p-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar descrição…"
          className="nb-input flex-1 px-3 py-2 text-sm"
        />
        <select value={month} onChange={(e) => setMonth(e.target.value)} className="nb-input px-2 py-2 text-sm">
          <option value="">Todos os meses</option>
          {months.map((m) => (
            <option key={m} value={m}>{ymLabel(m)}</option>
          ))}
        </select>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="nb-input px-2 py-2 text-sm">
          <option value="">Todas categorias</option>
          {data.categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select value={acc} onChange={(e) => setAcc(e.target.value)} className="nb-input px-2 py-2 text-sm">
          <option value="">Todas contas</option>
          {data.accounts.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
        {hasFilter && (
          <button onClick={clearFilters} className="nb-btn nb-btn-ghost px-3 py-2 text-xs">
            Limpar
          </button>
        )}
      </section>

      {/* Resumo do filtro */}
      <section className="mb-4 flex flex-wrap gap-2 text-xs font-bold uppercase tracking-wide">
        <span className="nb-chip bg-surface-2 px-2 py-1 text-muted">{real.length} lançamento(s)</span>
        <span className="nb-chip bg-surface-2 px-2 py-1 text-good">+ {BRL.format(inc)}</span>
        <span className="nb-chip bg-surface-2 px-2 py-1 text-critical">− {BRL.format(exp)}</span>
        <span className="nb-chip bg-surface-2 px-2 py-1 text-ink">saldo {BRL.format(inc - exp)}</span>
      </section>

      <section className="nb-card p-5">
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm font-semibold text-muted">
            {data.transactions.length === 0
              ? "Nenhuma transação ainda. Conecte uma conta pra o sync trazer o extrato."
              : "Nenhuma transação bate com os filtros."}
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-border-strong text-left text-[10px] uppercase tracking-[0.12em] text-muted">
                <th className="pb-2.5 font-bold">Data</th>
                <th className="pb-2.5 font-bold">Descrição</th>
                <th className="pb-2.5 font-bold">Categoria</th>
                <th className="pb-2.5 font-bold">Conta</th>
                <th className="pb-2.5 text-center font-bold" title="Transferência interna (fora dos totais)">
                  Transf.
                </th>
                <th className="pb-2.5 text-right font-bold">Valor</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr
                  key={t.id}
                  className={`border-b border-hairline last:border-0 ${t.isTransfer ? "opacity-50" : ""}`}
                >
                  <td className="py-2.5 tnum font-semibold text-ink-2">
                    {t.date.split("-").reverse().join("/")}
                  </td>
                  <td className="py-2.5 font-semibold text-ink">{t.description}</td>
                  <td className="py-2.5">
                    <select
                      value={t.categoryId ?? ""}
                      onChange={(e) => recategorize(t.id, e.target.value)}
                      className="nb-input max-w-[11rem] px-2 py-1 text-xs text-ink-2"
                    >
                      <option value="">— sem —</option>
                      {data.categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 text-ink-2">{accName(t.accountId)}</td>
                  <td className="py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={t.isTransfer}
                      onChange={(e) => toggleTransfer(t.id, e.target.checked)}
                      className="h-4 w-4 cursor-pointer accent-[var(--accent)]"
                      title="Marcar como transferência interna (não conta como gasto/receita)"
                    />
                  </td>
                  <td
                    className={`py-2.5 text-right tnum font-bold ${
                      t.isTransfer ? "text-muted" : t.type === "income" ? "text-good" : "text-ink"
                    }`}
                  >
                    {t.type === "income" ? "+" : "−"}
                    {BRL.format(t.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
