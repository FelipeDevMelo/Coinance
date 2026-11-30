"use client";

import { useState } from "react";
import {
  createInstallment,
  updateInstallment,
  deleteInstallment,
  setInstallmentPaid,
} from "@/lib/data";
import { installmentStatus, BRL } from "@/lib/finance";
import type { Installment, Category } from "@/lib/types";

// Accepts "1,234.50" (comma = thousands separator).
function parseAmount(s: string): number {
  return parseFloat(s.trim().replace(/,/g, ""));
}

function currentYM(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// "2026-07" → "Jul 2026"
function ymLabel(ym: string): string {
  const [y, m] = ym.slice(0, 7).split("-").map(Number);
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${names[m - 1]} ${y}`;
}

type FormState = {
  description: string;
  amount: string;
  installments: string;
  startMonth: string; // "YYYY-MM"
  categoryId: string;
};

function emptyForm(): FormState {
  return { description: "", amount: "", installments: "", startMonth: currentYM(), categoryId: "" };
}

export default function InstallmentsManager({
  installments,
  categories,
  paidIds,
  competenceYM,
  competenceLabel,
  onChanged,
}: {
  installments: Installment[];
  categories: Category[];
  paidIds: Set<string>;
  competenceYM: string; // "YYYY-MM"
  competenceLabel: string;
  onChanged: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const catName = (id: string | null) =>
    categories.find((c) => c.id === id)?.name ?? "—";

  // Total remaining: past payments count as paid; this month's only if not marked.
  const remainingTotal = installments.reduce(
    (a, i) => a + installmentStatus(i, competenceYM, paidIds.has(i.id)).remainingAmount,
    0
  );

  function openAdd() {
    setForm(emptyForm());
    setEditingId(null);
    setErr(null);
    setOpen(true);
  }

  function openEdit(i: Installment) {
    setForm({
      description: i.description,
      amount: String(i.amount),
      installments: String(i.installments),
      startMonth: i.startMonth.slice(0, 7),
      categoryId: i.categoryId ?? "",
    });
    setEditingId(i.id);
    setErr(null);
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseAmount(form.amount);
    const n = parseInt(form.installments, 10);
    if (!form.description.trim()) return setErr("Description is required.");
    if (!(amount > 0)) return setErr("Payment amount must be greater than zero.");
    if (!(n >= 1 && n <= 360)) return setErr("Number of payments must be between 1 and 360.");
    if (!/^\d{4}-\d{2}$/.test(form.startMonth)) return setErr("Choose the month of the first payment.");

    setBusy(true);
    setErr(null);
    const input = {
      description: form.description.trim(),
      amount,
      installments: n,
      startMonth: `${form.startMonth}-01`,
      categoryId: form.categoryId || null,
    };
    try {
      if (editingId) await updateInstallment(editingId, input);
      else await createInstallment(input);
      setOpen(false);
      await onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function remove(i: Installment) {
    if (!window.confirm(`Delete the installment plan "${i.description}"?`)) return;
    setBusy(true);
    try {
      await deleteInstallment(i.id);
      await onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function togglePaid(i: Installment, paid: boolean) {
    setBusy(true);
    try {
      await setInstallmentPaid(i.id, paid);
      await onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="nb-card mt-6 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-black uppercase tracking-tight text-ink">
          Installments
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className="nb-chip bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
            remaining: <span className="tnum text-ink">{BRL.format(remainingTotal)}</span>
          </span>
          <button
            onClick={openAdd}
            disabled={busy}
            className="nb-btn nb-btn-primary px-3 py-1.5 text-xs"
          >
            + New installment plan
          </button>
        </div>
      </div>

      {err && (
        <p className="mb-3 border-2 border-critical bg-critical/10 px-2 py-1 text-xs font-bold text-critical">
          {err}
        </p>
      )}

      {open && (
        <form
          onSubmit={submit}
          className="mb-4 grid grid-cols-2 gap-3 border-2 border-border-strong bg-surface-2 p-4 md:grid-cols-6"
        >
          <input
            autoFocus
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Description (e.g. Laptop)"
            className="nb-input col-span-2 px-3 py-2 text-sm"
          />
          <input
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            inputMode="decimal"
            placeholder="Payment amount"
            className="nb-input px-3 py-2 text-sm tnum"
          />
          <input
            value={form.installments}
            onChange={(e) => setForm({ ...form, installments: e.target.value })}
            inputMode="numeric"
            placeholder="No. of payments"
            className="nb-input px-3 py-2 text-sm tnum"
          />
          <input
            type="month"
            value={form.startMonth}
            onChange={(e) => setForm({ ...form, startMonth: e.target.value })}
            className="nb-input px-2 py-2 text-sm tnum"
            title="Month of the first payment"
          />
          <select
            value={form.categoryId}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            className="nb-input px-2 py-2 text-sm"
          >
            <option value="">— category —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="col-span-2 flex items-center gap-2 md:col-span-6">
            <button
              type="submit"
              disabled={busy}
              className="nb-btn nb-btn-primary px-4 py-2 text-xs"
            >
              {busy ? "Saving…" : editingId ? "Save" : "Add"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={busy}
              className="nb-btn nb-btn-ghost px-4 py-2 text-xs"
            >
              Cancel
            </button>
            {parseAmount(form.amount) > 0 && parseInt(form.installments, 10) > 0 && (
              <span className="text-[11px] font-bold uppercase tracking-wide text-muted">
                total: {BRL.format(parseAmount(form.amount) * parseInt(form.installments, 10))}
              </span>
            )}
          </div>
        </form>
      )}

      {installments.length === 0 ? (
        <p className="py-6 text-center text-sm font-semibold text-muted">
          No installment plans yet. Click “+ New installment plan”.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {installments.map((i) => {
            const paid = paidIds.has(i.id);
            const st = installmentStatus(i, competenceYM, paid);
            return (
              <li
                key={i.id}
                className={`border-2 border-hairline p-3.5 ${
                  st.finished ? "opacity-45" : paid ? "opacity-70" : ""
                }`}
              >
                {/* Row 1: paid + description · payment */}
                <div className="flex items-start justify-between gap-3">
                  <label className="flex min-w-0 flex-1 items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={paid}
                      disabled={busy || !st.activeThisMonth}
                      onChange={(e) => togglePaid(i, e.target.checked)}
                      className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[var(--good)] disabled:cursor-not-allowed disabled:opacity-40"
                      title={
                        st.activeThisMonth
                          ? paid
                            ? "This month's payment is paid"
                            : "Mark this month's payment as paid"
                          : "No payment this month"
                      }
                    />
                    <span
                      className={`min-w-0 break-words text-sm font-bold text-ink ${
                        paid ? "line-through" : ""
                      }`}
                    >
                      {i.description}
                    </span>
                  </label>
                  <span className="shrink-0 tnum text-base font-black text-ink">
                    {BRL.format(i.amount)}
                  </span>
                </div>

                {/* Row 2: category · progress · remaining */}
                <div className="mt-2 flex flex-wrap items-center gap-2 pl-[1.9rem] text-[11px] font-bold uppercase tracking-wide text-muted">
                  <span>{catName(i.categoryId)}</span>
                  <span className="nb-chip bg-surface-2 px-1.5 py-0.5 text-[10px] text-ink-2">
                    {st.finished
                      ? "paid off"
                      : st.notStarted
                      ? `starts ${ymLabel(i.startMonth)}`
                      : `${st.current}/${i.installments}`}
                  </span>
                  {!st.finished && (
                    <span>{BRL.format(st.remainingAmount)} left</span>
                  )}
                </div>

                {/* Row 3: actions */}
                <div className="mt-2.5 flex gap-1.5 pl-[1.9rem]">
                  <button
                    onClick={() => openEdit(i)}
                    disabled={busy}
                    className="nb-btn nb-btn-ghost px-3 py-1.5 text-[11px]"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => remove(i)}
                    disabled={busy}
                    className="nb-btn nb-btn-ghost px-3 py-1.5 text-[11px] text-critical"
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-4 text-xs text-muted">
        Remaining = payments still to come. Those from past months count as
        already charged to the card; mark {competenceLabel}'s payment as paid to
        remove it from the remaining total. Upcoming payments already enter the
        forecast above.
      </p>
    </section>
  );
}
