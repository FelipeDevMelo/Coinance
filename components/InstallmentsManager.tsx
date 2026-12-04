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
import { monthShort, parseAmount, tr } from "@/lib/i18n";

function currentYM(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// "2026-07" → "Jul 2026"
function ymLabel(ym: string): string {
  const [y, m] = ym.slice(0, 7).split("-").map(Number);
  return `${monthShort(m - 1)} ${y}`;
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
    if (!form.description.trim()) return setErr(tr("Description is required.", "A descrição é obrigatória."));
    if (!(amount > 0)) return setErr(tr("Payment amount must be greater than zero.", "O valor da parcela deve ser maior que zero."));
    if (!(n >= 1 && n <= 360)) return setErr(tr("Number of payments must be between 1 and 360.", "O número de parcelas deve ser entre 1 e 360."));
    if (!/^\d{4}-\d{2}$/.test(form.startMonth)) return setErr(tr("Choose the month of the first payment.", "Escolha o mês da primeira parcela."));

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
    if (!window.confirm(tr(`Delete the installment plan "${i.description}"?`, `Excluir o parcelamento "${i.description}"?`))) return;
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
          {tr("Installments", "Parcelamentos")}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className="nb-chip bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
            {tr("remaining:", "falta:")} <span className="tnum text-ink">{BRL.format(remainingTotal)}</span>
          </span>
          <button
            onClick={openAdd}
            disabled={busy}
            className="nb-btn nb-btn-primary px-3 py-1.5 text-xs"
          >
            {tr("+ New installment plan", "+ Novo parcelamento")}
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
            placeholder={tr("Description (e.g. Laptop)", "Descrição (ex.: Notebook)")}
            className="nb-input col-span-2 px-3 py-2 text-sm"
          />
          <input
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            inputMode="decimal"
            placeholder={tr("Payment amount", "Valor da parcela")}
            className="nb-input px-3 py-2 text-sm tnum"
          />
          <input
            value={form.installments}
            onChange={(e) => setForm({ ...form, installments: e.target.value })}
            inputMode="numeric"
            placeholder={tr("No. of payments", "Nº de parcelas")}
            className="nb-input px-3 py-2 text-sm tnum"
          />
          <input
            type="month"
            value={form.startMonth}
            onChange={(e) => setForm({ ...form, startMonth: e.target.value })}
            className="nb-input px-2 py-2 text-sm tnum"
            title={tr("Month of the first payment", "Mês da primeira parcela")}
          />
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
          <div className="col-span-2 flex items-center gap-2 md:col-span-6">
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
            {parseAmount(form.amount) > 0 && parseInt(form.installments, 10) > 0 && (
              <span className="text-[11px] font-bold uppercase tracking-wide text-muted">
                {tr("total:", "total:")} {BRL.format(parseAmount(form.amount) * parseInt(form.installments, 10))}
              </span>
            )}
          </div>
        </form>
      )}

      {installments.length === 0 ? (
        <p className="py-6 text-center text-sm font-semibold text-muted">
          {tr("No installment plans yet. Click “+ New installment plan”.", "Nenhum parcelamento ainda. Clique em “+ Novo parcelamento”.")}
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
                            ? tr("This month's payment is paid", "Parcela do mês paga")
                            : tr("Mark this month's payment as paid", "Marcar a parcela do mês como paga")
                          : tr("No payment this month", "Sem parcela neste mês")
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
                      ? tr("paid off", "quitado")
                      : st.notStarted
                      ? tr(`starts ${ymLabel(i.startMonth)}`, `começa em ${ymLabel(i.startMonth)}`)
                      : `${st.current}/${i.installments}`}
                  </span>
                  {!st.finished && (
                    <span>{tr(`${BRL.format(st.remainingAmount)} left`, `faltam ${BRL.format(st.remainingAmount)}`)}</span>
                  )}
                </div>

                {/* Row 3: actions */}
                <div className="mt-2.5 flex gap-1.5 pl-[1.9rem]">
                  <button
                    onClick={() => openEdit(i)}
                    disabled={busy}
                    className="nb-btn nb-btn-ghost px-3 py-1.5 text-[11px]"
                  >
                    {tr("Edit", "Editar")}
                  </button>
                  <button
                    onClick={() => remove(i)}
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
          `Remaining = payments still to come. Those from past months count as already charged to the card; mark ${competenceLabel}'s payment as paid to remove it from the remaining total. Upcoming payments already enter the forecast above.`,
          `Falta = parcelas que ainda vêm. As de meses passados contam como já cobradas no cartão; marque a de ${competenceLabel} como paga para tirá-la do total. As próximas já entram na projeção acima.`
        )}
      </p>
    </section>
  );
}
