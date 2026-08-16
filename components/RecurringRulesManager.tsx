"use client";

import { useState } from "react";
import { createRule, updateRule, deleteRule, setPaid } from "@/lib/data";
import { fixedMonthlyLoad, BRL } from "@/lib/finance";
import type { RecurringRule, Category, Goal, TxType } from "@/lib/types";

// Aceita "70", "70,50" e "1.234,56" (vírgula = decimal). Dot decimal também.
function parseAmount(s: string): number {
  let v = s.trim();
  if (v.includes(",")) v = v.replace(/\./g, "").replace(",", ".");
  return parseFloat(v);
}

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
    if (!form.description.trim()) return setErr("Descrição é obrigatória.");
    if (!(amount > 0)) return setErr("Valor tem que ser maior que zero.");
    if (!(day >= 1 && day <= 31)) return setErr("Dia tem que ser entre 1 e 31.");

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
    if (!window.confirm(`Remover a fixa "${r.description}"?`)) return;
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
          Regras fixas
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className="nb-chip bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
            saldo fixo:{" "}
            <span className="tnum text-ink">{BRL.format(fixed.net)}</span> /mês
          </span>
          <span className="nb-chip bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
            {paidCount}/{rules.length} pagas · {competenceLabel}
          </span>
          <button
            onClick={openAdd}
            disabled={busy}
            className="nb-btn nb-btn-primary px-3 py-1.5 text-xs"
          >
            + Nova fixa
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
            placeholder="Descrição"
            className="nb-input col-span-2 px-3 py-2 text-sm"
          />
          <select
            value={form.type}
            onChange={(e) =>
              setForm({ ...form, type: e.target.value as TxType })
            }
            className="nb-input px-2 py-2 text-sm"
          >
            <option value="expense">Despesa</option>
            <option value="income">Receita</option>
          </select>
          <select
            value={form.categoryId}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            className="nb-input px-2 py-2 text-sm"
          >
            <option value="">— categoria —</option>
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
            placeholder="Dia"
            className="nb-input px-3 py-2 text-sm tnum"
          />
          <input
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            inputMode="decimal"
            placeholder="Valor"
            className="nb-input px-3 py-2 text-sm tnum"
          />
          <label className="col-span-2 flex items-center gap-2 md:col-span-6">
            <span className="text-[11px] font-bold uppercase tracking-wide text-muted">
              Alimenta a meta
            </span>
            <select
              value={form.goalId}
              onChange={(e) => setForm({ ...form, goalId: e.target.value })}
              className="nb-input px-2 py-2 text-sm"
            >
              <option value="">— nenhuma —</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
            <span className="text-[10px] text-muted">
              (ao marcar pago, o valor vai pra meta)
            </span>
          </label>
          <div className="col-span-2 flex gap-2 md:col-span-6">
            <button
              type="submit"
              disabled={busy}
              className="nb-btn nb-btn-primary px-4 py-2 text-xs"
            >
              {busy ? "Salvando…" : editingId ? "Salvar" : "Adicionar"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={busy}
              className="nb-btn nb-btn-ghost px-4 py-2 text-xs"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {rules.length === 0 ? (
        <p className="py-6 text-center text-sm font-semibold text-muted">
          Nenhuma fixa cadastrada. Clique em “+ Nova fixa”.
        </p>
      ) : (
        <div className="nb-scroll -mx-1 px-1">
        <table className="w-full min-w-[34rem] text-sm">
          <thead>
            <tr className="border-b-2 border-border-strong text-left text-[10px] uppercase tracking-[0.12em] text-muted">
              <th className="pb-2.5 text-center font-bold">Pago</th>
              <th className="pb-2.5 font-bold">Descrição</th>
              <th className="pb-2.5 font-bold">Categoria</th>
              <th className="pb-2.5 text-center font-bold">Dia</th>
              <th className="pb-2.5 text-right font-bold">Valor</th>
              <th className="pb-2.5 text-right font-bold">Ações</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((r) => {
              const paid = paidIds.has(r.id);
              return (
                <tr
                  key={r.id}
                  className={`border-b border-hairline last:border-0 ${
                    paid ? "opacity-55" : ""
                  }`}
                >
                  <td className="py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={paid}
                      disabled={busy}
                      onChange={(e) => togglePaid(r, e.target.checked)}
                      className="h-4 w-4 cursor-pointer accent-[var(--good)]"
                      title={paid ? "Marcada como paga" : "Marcar como paga"}
                    />
                  </td>
                  <td className="py-2.5 font-semibold text-ink">
                    <span className={paid ? "line-through" : ""}>{r.description}</span>
                    {goalName(r.goalId) && (
                      <span className="ml-2 nb-chip bg-surface-2 px-1.5 py-0.5 text-[9px] text-accent">
                        → {goalName(r.goalId)}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 text-ink-2">{catName(r.categoryId)}</td>
                  <td className="py-2.5 text-center tnum font-semibold text-ink-2">
                    {r.dayOfMonth}
                  </td>
                  <td
                    className={`py-2.5 text-right tnum font-bold ${
                      r.type === "income" ? "text-good" : "text-ink"
                    }`}
                  >
                    {r.type === "income" ? "+" : "−"}
                    {BRL.format(r.amount)}
                  </td>
                  <td className="py-2.5">
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => openEdit(r)}
                        disabled={busy}
                        className="nb-btn nb-btn-ghost px-2 py-1 text-[11px]"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => remove(r)}
                        disabled={busy}
                        className="nb-btn nb-btn-ghost px-2 py-1 text-[11px] text-critical"
                      >
                        Remover
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      )}

      <p className="mt-4 text-xs text-muted">
        “Pago” vale só para o mês corrente ({competenceLabel}); no próximo mês
        reinicia. Cadastrou uma vez, o app projeta pra frente.
      </p>
    </section>
  );
}
