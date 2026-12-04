"use client";

import { useState } from "react";
import type { Category, Transaction, TransactionInput, TxType } from "@/lib/types";
import { parseAmount, tr } from "@/lib/i18n";

function today(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Add/edit form for a hand-typed transaction.
export default function TransactionForm({
  initial,
  categories,
  onSave,
  onCancel,
}: {
  initial: Transaction | null;
  categories: Category[];
  onSave: (input: TransactionInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [type, setType] = useState<TxType>(initial?.type ?? "expense");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [date, setDate] = useState(initial?.date ?? today());
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = parseAmount(amount);
    if (!description.trim()) return setErr(tr("Enter a description.", "Digite uma descrição."));
    if (!Number.isFinite(value) || value <= 0) return setErr(tr("Enter an amount greater than zero.", "Digite um valor maior que zero."));
    setBusy(true);
    setErr(null);
    try {
      await onSave({
        type,
        description: description.trim(),
        amount: value,
        date,
        categoryId: categoryId || null,
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : (e as { message?: string }).message ?? String(e));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="nb-card mb-4 grid gap-2 p-4 sm:grid-cols-2">
      <select value={type} onChange={(e) => setType(e.target.value as TxType)} aria-label={tr("Type", "Tipo")} className="nb-input px-3 py-2 text-sm">
        <option value="expense">{tr("Expense", "Despesa")}</option>
        <option value="income">{tr("Income", "Receita")}</option>
      </select>
      <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} aria-label={tr("Date", "Data")} className="nb-input px-3 py-2 text-sm" />
      <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={tr("Description", "Descrição")} aria-label={tr("Description", "Descrição")} maxLength={200} className="nb-input px-3 py-2 text-sm" />
      <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={tr("Amount (R$)", "Valor (R$)")} aria-label={tr("Amount", "Valor")} inputMode="decimal" className="nb-input px-3 py-2 text-sm" />
      <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label={tr("Category", "Categoria")} className="nb-input px-3 py-2 text-sm sm:col-span-2">
        <option value="">{tr("— uncategorized —", "— sem categoria —")}</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
      {err && (
        <p className="border-2 border-critical bg-critical/10 px-2 py-0.5 text-xs font-bold text-critical sm:col-span-2">{err}</p>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={busy} className="nb-btn nb-btn-primary px-4 py-2 text-sm">
          {busy ? tr("Saving…", "Salvando…") : initial ? tr("Save changes", "Salvar alterações") : tr("Add", "Adicionar")}
        </button>
        <button type="button" onClick={onCancel} className="nb-btn nb-btn-ghost px-4 py-2 text-sm">
          {tr("Cancel", "Cancelar")}
        </button>
      </div>
    </form>
  );
}
