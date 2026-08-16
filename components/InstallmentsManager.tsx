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

function parseAmount(s: string): number {
  let v = s.trim();
  if (v.includes(",")) v = v.replace(/\./g, "").replace(",", ".");
  return parseFloat(v);
}

function currentYM(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// "2026-07" → "jul/2026"
function ymLabel(ym: string): string {
  const [y, m] = ym.slice(0, 7).split("-").map(Number);
  const nomes = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  return `${nomes[m - 1]}/${y}`;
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

  // Restante total: passadas contam como pagas; a do mês só se não marcada.
  const restanteTotal = installments.reduce(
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
    if (!form.description.trim()) return setErr("Descrição é obrigatória.");
    if (!(amount > 0)) return setErr("Valor da parcela tem que ser maior que zero.");
    if (!(n >= 1 && n <= 360)) return setErr("Nº de parcelas tem que ser entre 1 e 360.");
    if (!/^\d{4}-\d{2}$/.test(form.startMonth)) return setErr("Escolha o mês da 1ª parcela.");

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
    if (!window.confirm(`Remover o parcelamento "${i.description}"?`)) return;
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
          Parcelamentos
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className="nb-chip bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
            restante: <span className="tnum text-ink">{BRL.format(restanteTotal)}</span>
          </span>
          <button
            onClick={openAdd}
            disabled={busy}
            className="nb-btn nb-btn-primary px-3 py-1.5 text-xs"
          >
            + Nova compra parcelada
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
            placeholder="Descrição (ex.: Notebook)"
            className="nb-input col-span-2 px-3 py-2 text-sm"
          />
          <input
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            inputMode="decimal"
            placeholder="Valor da parcela"
            className="nb-input px-3 py-2 text-sm tnum"
          />
          <input
            value={form.installments}
            onChange={(e) => setForm({ ...form, installments: e.target.value })}
            inputMode="numeric"
            placeholder="Nº parcelas"
            className="nb-input px-3 py-2 text-sm tnum"
          />
          <input
            type="month"
            value={form.startMonth}
            onChange={(e) => setForm({ ...form, startMonth: e.target.value })}
            className="nb-input px-2 py-2 text-sm tnum"
            title="Mês da 1ª parcela"
          />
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
          <div className="col-span-2 flex items-center gap-2 md:col-span-6">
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
          Nenhuma compra parcelada. Clique em “+ Nova compra parcelada”.
        </p>
      ) : (
        <div className="nb-scroll -mx-1 px-1">
        <table className="w-full min-w-[40rem] text-sm">
          <thead>
            <tr className="border-b-2 border-border-strong text-left text-[10px] uppercase tracking-[0.12em] text-muted">
              <th className="pb-2.5 text-center font-bold">Pago</th>
              <th className="pb-2.5 font-bold">Descrição</th>
              <th className="pb-2.5 font-bold">Categoria</th>
              <th className="pb-2.5 text-center font-bold">Progresso</th>
              <th className="pb-2.5 text-right font-bold">Parcela</th>
              <th className="pb-2.5 text-right font-bold">Restante</th>
              <th className="pb-2.5 text-right font-bold">Ações</th>
            </tr>
          </thead>
          <tbody>
            {installments.map((i) => {
              const paid = paidIds.has(i.id);
              const st = installmentStatus(i, competenceYM, paid);
              return (
                <tr
                  key={i.id}
                  className={`border-b border-hairline last:border-0 ${
                    st.finished ? "opacity-45" : paid ? "opacity-70" : ""
                  }`}
                >
                  <td className="py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={paid}
                      disabled={busy || !st.activeThisMonth}
                      onChange={(e) => togglePaid(i, e.target.checked)}
                      className="h-4 w-4 cursor-pointer accent-[var(--good)] disabled:cursor-not-allowed"
                      title={
                        st.activeThisMonth
                          ? paid
                            ? "Parcela do mês paga"
                            : "Marcar parcela do mês como paga"
                          : "Sem parcela neste mês"
                      }
                    />
                  </td>
                  <td className={`py-2.5 font-semibold text-ink ${paid ? "line-through" : ""}`}>
                    {i.description}
                  </td>
                  <td className="py-2.5 text-ink-2">{catName(i.categoryId)}</td>
                  <td className="py-2.5 text-center">
                    <span className="nb-chip bg-surface-2 px-1.5 py-0.5 text-[10px] text-ink-2">
                      {st.finished
                        ? "quitado"
                        : st.notStarted
                        ? `início ${ymLabel(i.startMonth)}`
                        : `${st.current}/${i.installments}`}
                    </span>
                  </td>
                  <td className="py-2.5 text-right tnum font-bold text-ink">
                    {BRL.format(i.amount)}
                  </td>
                  <td className="py-2.5 text-right tnum font-semibold text-ink-2">
                    {BRL.format(st.remainingAmount)}
                  </td>
                  <td className="py-2.5">
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => openEdit(i)}
                        disabled={busy}
                        className="nb-btn nb-btn-ghost px-2 py-1 text-[11px]"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => remove(i)}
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
        Restante = parcelas ainda por vir. As de meses passados contam como já
        cobradas no cartão; marque a parcela de {competenceLabel} como paga pra
        tirá-la do restante. As que faltam já entram na projeção acima.
      </p>
    </section>
  );
}
