"use client";

import { useState } from "react";
import type { Category, Transaction, TransactionInput, TxType } from "@/lib/types";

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
    const value = Number(amount.replace(",", "."));
    if (!description.trim()) return setErr("Enter a description.");
    if (!Number.isFinite(value) || value <= 0) return setErr("Enter an amount greater than zero.");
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
      <select value={type} onChange={(e) => setType(e.target.value as TxType)} aria-label="Type" className="nb-input px-3 py-2 text-sm">
        <option value="expense">Expense</option>
        <option value="income">Income</option>
      </select>
      <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" className="nb-input px-3 py-2 text-sm" />
      <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" aria-label="Description" maxLength={200} className="nb-input px-3 py-2 text-sm" />
      <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (R$)" aria-label="Amount" inputMode="decimal" className="nb-input px-3 py-2 text-sm" />
      <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Category" className="nb-input px-3 py-2 text-sm sm:col-span-2">
        <option value="">— uncategorized —</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
      {err && (
        <p className="border-2 border-critical bg-critical/10 px-2 py-0.5 text-xs font-bold text-critical sm:col-span-2">{err}</p>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={busy} className="nb-btn nb-btn-primary px-4 py-2 text-sm">
          {busy ? "Saving…" : initial ? "Save changes" : "Add"}
        </button>
        <button type="button" onClick={onCancel} className="nb-btn nb-btn-ghost px-4 py-2 text-sm">
          Cancel
        </button>
      </div>
    </form>
  );
}
