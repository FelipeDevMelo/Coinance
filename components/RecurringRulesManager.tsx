"use client";

import { useState } from "react";
import { createRule, updateRule, deleteRule, setPaid } from "@/lib/data";
import { fixedMonthlyLoad, BRL } from "@/lib/finance";
import type { RecurringRule, Category, Goal, TxType } from "@/lib/types";
import { parseAmount, tr } from "@/lib/i18n";

type FormState = {
  description: string;
  type: TxType;
  amount: string;
  day: string;
  categoryId: string;
  goalId: string;
};

const EMPTY: FormState = {
  description: "",
  type: "expense",
  amount: "",
  day: "",
  categoryId: "",
  goalId: "",
};

export default function RecurringRulesManager({
  rules,
  categories,
  goals,
  paidIds,
  competenceLabel,
  onChanged,
}: {
  rules: RecurringRule[];
  categories: Category[];
  goals: Goal[];
  paidIds: Set<string>;
  competenceLabel: string;
  onChanged: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const catName = (id: string) =>
    categories.find((c) => c.id === id)?.name ?? "—";
  const goalName = (id: string | null) =>
    goals.find((g) => g.id === id)?.name ?? null;
  const fixed = fixedMonthlyLoad(rules);
  const paidCount = rules.filter((r) => paidIds.has(r.id)).length;

  function openAdd() {
    setForm(EMPTY);
    setEditingId(null);
    setErr(null);
    setOpen(true);
  }

  function openEdit(r: RecurringRule) {
    setForm({
      description: r.description,
      type: r.type,
      amount: String(r.amount),
      day: String(r.dayOfMonth),
      categoryId: r.categoryId ?? "",
      goalId: r.goalId ?? "",
    });
    setEditingId(r.id);
    setErr(null);
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseAmount(form.amount);
    const day = parseInt(form.day, 10);
    if (!form.description.trim()) return setErr(tr("Description is required.", "A descrição é obrigatória."));
    if (!(amount > 0)) return setErr(tr("Amount must be greater than zero.", "O valor deve ser maior que zero."));
    if (!(day >= 1 && day <= 31)) return setErr(tr("Day must be between 1 and 31.", "O dia deve ser entre 1 e 31."));

    setBusy(true);
    setErr(null);
    const input = {
      description: form.description.trim(),
      type: form.type,
      amount,
      dayOfMonth: day,
      categoryId: form.categoryId || null,
      goalId: form.goalId || null,
    };
    try {
      if (editingId) await updateRule(editingId, input);
      else await createRule(input);
      setOpen(false);
      await onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function remove(r: RecurringRule) {
    if (!window.confirm(tr(`Delete the recurring rule "${r.description}"?`, `Excluir a conta fixa "${r.description}"?`))) return;
    setBusy(true);
    try {
      await deleteRule(r.id);
      await onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function togglePaid(r: RecurringRule, paid: boolean) {
    setBusy(true);
    try {
      await setPaid(r.id, paid);
      await onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="nb-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="nb-mark text-base font-black uppercase tracking-tight text-ink">
          {tr("Recurring rules", "Contas fixas")}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className="nb-chip bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
            {tr("fixed net:", "líquido fixo:")}{" "}
            <span className="tnum text-ink">{BRL.format(fixed.net)}</span> {tr("/month", "/mês")}
          </span>
          <span className="nb-chip bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
            {paidCount}/{rules.length} {tr("paid", "pagas")} · {competenceLabel}
          </span>
          <button
            onClick={openAdd}
            disabled={busy}
            className="nb-btn nb-btn-primary px-3 py-1.5 text-xs"
          >
            {tr("+ New rule", "+ Nova fixa")}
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
            placeholder={tr("Description", "Descrição")}
            className="nb-input col-span-2 px-3 py-2 text-sm"
          />
          <select
            value={form.type}
            onChange={(e) =>
              setForm({ ...form, type: e.target.value as TxType })
            }
            className="nb-input px-2 py-2 text-sm"
          >
            <option value="expense">{tr("Expense", "Despesa")}</option>
            <option value="income">{tr("Income", "Receita")}</option>
          </select>
          <select
            value={form.categoryId}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            className="nb-input px-2 py-2 text-sm"
          >
            <option value="">{tr("— category —", "— categoria —")}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            value={form.day}
            onChange={(e) => setForm({ ...form, day: e.target.value })}
            inputMode="numeric"
            placeholder={tr("Day", "Dia")}
            className="nb-input px-3 py-2 text-sm tnum"
          />
          <input
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            inputMode="decimal"
            placeholder={tr("Amount", "Valor")}
            className="nb-input px-3 py-2 text-sm tnum"
          />
          <label className="col-span-2 flex items-center gap-2 md:col-span-6">
            <span className="text-[11px] font-bold uppercase tracking-wide text-muted">
              {tr("Feeds goal", "Alimenta a meta")}
            </span>
            <select
              value={form.goalId}
              onChange={(e) => setForm({ ...form, goalId: e.target.value })}
              className="nb-input px-2 py-2 text-sm"
            >
              <option value="">{tr("— none —", "— nenhuma —")}</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
            <span className="text-[10px] text-muted">
              {tr("(when marked as paid, the amount goes to the goal)", "(ao marcar como paga, o valor vai para a meta)")}
            </span>
          </label>
          <div className="col-span-2 flex gap-2 md:col-span-6">
            <button
              type="submit"
              disabled={busy}
              className="nb-btn nb-btn-primary px-4 py-2 text-xs"
            >
              {busy ? tr("Saving…", "Salvando…") : editingId ? tr("Save", "Salvar") : tr("Add", "Adicionar")}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={busy}
              className="nb-btn nb-btn-ghost px-4 py-2 text-xs"
            >
              {tr("Cancel", "Cancelar")}
            </button>
          </div>
        </form>
      )}

      {rules.length === 0 ? (
        <p className="py-6 text-center text-sm font-semibold text-muted">
          {tr("No recurring rules yet. Click “+ New rule”.", "Nenhuma conta fixa ainda. Clique em “+ Nova fixa”.")}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rules.map((r) => {
            const paid = paidIds.has(r.id);
            return (
              <li
                key={r.id}
                className={`border-2 border-hairline p-3.5 ${paid ? "opacity-60" : ""}`}
              >
                {/* Row 1: paid + description · amount */}
                <div className="flex items-start justify-between gap-3">
                  <label className="flex min-w-0 flex-1 items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={paid}
                      disabled={busy}
                      onChange={(e) => togglePaid(r, e.target.checked)}
                      className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[var(--good)]"
                      title={paid ? tr("Marked as paid", "Marcada como paga") : tr("Mark as paid", "Marcar como paga")}
                    />
                    <span
                      className={`min-w-0 break-words text-sm font-bold text-ink ${
                        paid ? "line-through" : ""
                      }`}
                    >
                      {r.description}
                    </span>
                  </label>
                  <span
                    className={`shrink-0 tnum text-base font-black ${
                      r.type === "income" ? "text-good" : "text-ink"
                    }`}
                  >
                    {r.type === "income" ? "+" : "−"}
                    {BRL.format(r.amount)}
                  </span>
                </div>

                {/* Row 2: category · day · goal */}
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 pl-[1.9rem] text-[11px] font-bold uppercase tracking-wide text-muted">
                  <span>{catName(r.categoryId)}</span>
                  <span>·</span>
                  <span>{tr("day", "dia")} {r.dayOfMonth}</span>
                  {goalName(r.goalId) && (
                    <span className="nb-chip bg-surface-2 px-1.5 py-0.5 text-[9px] text-accent">
                      → {goalName(r.goalId)}
                    </span>
                  )}
                </div>

                {/* Row 3: actions */}
                <div className="mt-2.5 flex gap-1.5 pl-[1.9rem]">
                  <button
                    onClick={() => openEdit(r)}
                    disabled={busy}
                    className="nb-btn nb-btn-ghost px-3 py-1.5 text-[11px]"
                  >
                    {tr("Edit", "Editar")}
                  </button>
                  <button
                    onClick={() => remove(r)}
                    disabled={busy}
                    className="nb-btn nb-btn-ghost px-3 py-1.5 text-[11px] text-critical"
                  >
                    {tr("Delete", "Excluir")}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-4 text-xs text-muted">
        {tr(
          `“Paid” only applies to the current month (${competenceLabel}); it resets next month. Add a rule once and the app forecasts it forward.`,
          `“Paga” vale só para o mês atual (${competenceLabel}) e zera no mês seguinte. Cadastre uma vez e o app projeta para a frente.`
        )}
      </p>
    </section>
  );
}
