"use client";

import { useCallback, useEffect, useState } from "react";
import { Loading, ErrorBox } from "@/components/States";
import PageHeader from "@/components/PageHeader";
import { getGoals, createGoal, updateGoal, deleteGoal } from "@/lib/data";
import { BRL } from "@/lib/finance";
import type { Goal } from "@/lib/types";
import { parseAmount, tr } from "@/lib/i18n";

export default function Goals() {
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [current, setCurrent] = useState("");
  const [deltas, setDeltas] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      setGoals(await getGoals());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorBox message={error} />;
  if (!goals) return <Loading />;

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function add() {
    const t = parseAmount(target);
    const c = current ? parseAmount(current) : 0;
    if (!name.trim()) return setErr(tr("Give the goal a name.", "Dê um nome à meta."));
    if (!(t > 0)) return setErr(tr("Target must be greater than zero.", "O objetivo deve ser maior que zero."));
    run(async () => {
      await createGoal(name.trim(), t, c || 0);
      setName("");
      setTarget("");
      setCurrent("");
    });
  }

  // Adds/subtracts from the current amount (quick contribution).
  function applyDelta(g: Goal, sign: 1 | -1) {
    const d = parseAmount(deltas[g.id] ?? "");
    if (!(d > 0)) return setErr(tr("Enter an amount to add/withdraw.", "Digite um valor para aportar ou retirar."));
    const next = Math.max(g.current + sign * d, 0);
    run(async () => {
      await updateGoal(g.id, { current: next });
      setDeltas((s) => ({ ...s, [g.id]: "" }));
    });
  }

  return (
    <div>
      <PageHeader
        title={tr("Goals", "Metas")}
        subtitle={tr("Emergency fund and other savings goals", "Reserva de emergência e outros objetivos")}
      />

      {err && (
        <p className="mb-4 border-2 border-critical bg-critical/10 px-2 py-1 text-xs font-bold text-critical">
          {err}
        </p>
      )}

      {/* New goal */}
      <section className="nb-card mb-6 p-5">
        <h2 className="mb-2 text-xs font-black uppercase tracking-wide text-muted">{tr("New goal", "Nova meta")}</h2>
        <div className="flex flex-col gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={tr("Name (e.g. Emergency fund)", "Nome (ex.: Reserva de emergência)")}
            className="nb-input w-full px-3 py-2 text-sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              inputMode="decimal"
              placeholder={tr("Target (BRL)", "Objetivo (R$)")}
              className="nb-input min-w-[7rem] flex-1 px-3 py-2 text-sm tnum"
            />
            <input
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              inputMode="decimal"
              placeholder={tr("Saved so far (BRL)", "Já guardado (R$)")}
              className="nb-input min-w-[7rem] flex-1 px-3 py-2 text-sm tnum"
            />
            <button onClick={add} disabled={busy} className="nb-btn nb-btn-primary px-4 py-2 text-xs">
              {tr("Create", "Criar")}
            </button>
          </div>
        </div>
      </section>

      {goals.length === 0 ? (
        <p className="py-6 text-center text-sm font-semibold text-muted">{tr("No goals yet.", "Nenhuma meta ainda.")}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {goals.map((g) => {
            const pct = Math.min((g.current / g.target) * 100, 100);
            const done = g.current >= g.target;
            const remaining = Math.max(g.target - g.current, 0);
            return (
              <section key={g.id} className="nb-card p-5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <h3 className="font-black uppercase tracking-tight text-ink">{g.name}</h3>
                  <button
                    onClick={() =>
                      window.confirm(tr(`Delete the goal "${g.name}"?`, `Excluir a meta "${g.name}"?`)) &&
                      run(async () => deleteGoal(g.id))
                    }
                    disabled={busy}
                    className="nb-btn nb-btn-ghost px-2 py-0.5 text-[10px] text-critical"
                  >
                    {tr("Delete", "Excluir")}
                  </button>
                </div>
                <div className="mb-2 text-sm font-bold tnum text-ink-2">
                  {BRL.format(g.current)}{" "}
                  <span className="text-muted">/ {BRL.format(g.target)}</span>
                </div>
                <div className="mb-2 h-4 w-full border-2 border-border-strong bg-surface-2">
                  <div
                    className="h-full"
                    style={{ width: `${pct}%`, background: done ? "var(--good)" : "var(--accent)" }}
                  />
                </div>
                <div className="mb-3 text-[11px] font-bold uppercase tracking-wide text-muted">
                  {done
                    ? tr("🎉 goal reached!", "🎉 meta atingida!")
                    : tr(`${BRL.format(remaining)} to go (${pct.toFixed(0)}%)`, `faltam ${BRL.format(remaining)} (${pct.toFixed(0)}%)`)}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    value={deltas[g.id] ?? ""}
                    onChange={(e) => setDeltas((s) => ({ ...s, [g.id]: e.target.value }))}
                    inputMode="decimal"
                    placeholder={tr("amount", "valor")}
                    className="nb-input w-24 px-2 py-1 text-sm tnum"
                  />
                  <button
                    onClick={() => applyDelta(g, 1)}
                    disabled={busy}
                    className="nb-btn nb-btn-primary px-3 py-1 text-xs"
                  >
                    {tr("+ Contribute", "+ Aportar")}
                  </button>
                  <button
                    onClick={() => applyDelta(g, -1)}
                    disabled={busy}
                    className="nb-btn nb-btn-ghost px-3 py-1 text-xs"
                  >
                    {tr("− Withdraw", "− Retirar")}
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
