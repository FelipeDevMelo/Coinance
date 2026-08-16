"use client";

import { useCallback, useEffect, useState } from "react";
import { Loading, ErrorBox } from "@/components/States";
import { getGoals, createGoal, updateGoal, deleteGoal } from "@/lib/data";
import { BRL } from "@/lib/finance";
import type { Goal } from "@/lib/types";

function parseAmount(s: string): number {
  let v = s.trim();
  if (v.includes(",")) v = v.replace(/\./g, "").replace(",", ".");
  return parseFloat(v);
}

export default function Metas() {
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
    if (!name.trim()) return setErr("Dê um nome à meta.");
    if (!(t > 0)) return setErr("Alvo tem que ser maior que zero.");
    run(async () => {
      await createGoal(name.trim(), t, c || 0);
      setName("");
      setTarget("");
      setCurrent("");
    });
  }

  // Soma/subtrai do valor atual (aporte rápido).
  function applyDelta(g: Goal, sign: 1 | -1) {
    const d = parseAmount(deltas[g.id] ?? "");
    if (!(d > 0)) return setErr("Informe um valor pra somar/tirar.");
    const next = Math.max(g.current + sign * d, 0);
    run(async () => {
      await updateGoal(g.id, { current: next });
      setDeltas((s) => ({ ...s, [g.id]: "" }));
    });
  }

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6">
        <h1 className="inline-block border-2 border-border-strong bg-accent px-3 py-1.5 text-2xl font-black uppercase tracking-tight text-accent-ink shadow-brutal-sm">
          Metas
        </h1>
        <p className="mt-3 text-xs font-bold uppercase tracking-[0.15em] text-muted">
          Reserva de emergência e outros objetivos
        </p>
      </header>

      {err && (
        <p className="mb-4 border-2 border-critical bg-critical/10 px-2 py-1 text-xs font-bold text-critical">
          {err}
        </p>
      )}

      {/* Nova meta */}
      <section className="nb-card mb-6 p-5">
        <h2 className="mb-2 text-xs font-black uppercase tracking-wide text-muted">Nova meta</h2>
        <div className="flex flex-col gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome (ex.: Reserva de emergência)"
            className="nb-input w-full px-3 py-2 text-sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              inputMode="decimal"
              placeholder="Alvo (R$)"
              className="nb-input min-w-[7rem] flex-1 px-3 py-2 text-sm tnum"
            />
            <input
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              inputMode="decimal"
              placeholder="Já tenho (R$)"
              className="nb-input min-w-[7rem] flex-1 px-3 py-2 text-sm tnum"
            />
            <button onClick={add} disabled={busy} className="nb-btn nb-btn-primary px-4 py-2 text-xs">
              Criar
            </button>
          </div>
        </div>
      </section>

      {goals.length === 0 ? (
        <p className="py-6 text-center text-sm font-semibold text-muted">Nenhuma meta ainda.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g) => {
            const pct = Math.min((g.current / g.target) * 100, 100);
            const done = g.current >= g.target;
            const falta = Math.max(g.target - g.current, 0);
            return (
              <section key={g.id} className="nb-card p-5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <h3 className="font-black uppercase tracking-tight text-ink">{g.name}</h3>
                  <button
                    onClick={() =>
                      window.confirm(`Apagar a meta "${g.name}"?`) &&
                      run(async () => deleteGoal(g.id))
                    }
                    disabled={busy}
                    className="nb-btn nb-btn-ghost px-2 py-0.5 text-[10px] text-critical"
                  >
                    Apagar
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
                  {done ? "🎉 meta batida!" : `faltam ${BRL.format(falta)} (${pct.toFixed(0)}%)`}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    value={deltas[g.id] ?? ""}
                    onChange={(e) => setDeltas((s) => ({ ...s, [g.id]: e.target.value }))}
                    inputMode="decimal"
                    placeholder="valor"
                    className="nb-input w-24 px-2 py-1 text-sm tnum"
                  />
                  <button
                    onClick={() => applyDelta(g, 1)}
                    disabled={busy}
                    className="nb-btn nb-btn-primary px-3 py-1 text-xs"
                  >
                    + Aportar
                  </button>
                  <button
                    onClick={() => applyDelta(g, -1)}
                    disabled={busy}
                    className="nb-btn nb-btn-ghost px-3 py-1 text-xs"
                  >
                    − Retirar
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
