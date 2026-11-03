"use client";

import { useCallback, useEffect, useState } from "react";
import { Loading, ErrorBox } from "@/components/States";
import PageHeader from "@/components/PageHeader";
import {
  getCategories,
  getCategoryUsage,
  createCategory,
  updateCategory,
  deleteCategory,
  mergeCategories,
  getCategoryRules,
  createCategoryRule,
  deleteCategoryRule,
  applyCategoryRules,
  getTransactions,
} from "@/lib/data";
import type { Category, CategoryRule, Transaction } from "@/lib/types";

const PALETTE = [
  "--series-1", "--series-2", "--series-3", "--series-4",
  "--series-5", "--series-6", "--series-7", "--series-8",
];

export default function Categorias() {
  const [cats, setCats] = useState<Category[] | null>(null);
  const [usage, setUsage] = useState<Map<string, number>>(new Map());
  const [rules, setRules] = useState<CategoryRule[]>([]);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  // criar
  const [newName, setNewName] = useState("");
  // editar inline
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  // mesclar
  const [mergeFrom, setMergeFrom] = useState("");
  const [mergeTo, setMergeTo] = useState("");
  // regra
  const [ruleText, setRuleText] = useState("");
  const [ruleCat, setRuleCat] = useState("");

  const load = useCallback(async () => {
    try {
      const [c, u, rl, t] = await Promise.all([
        getCategories(),
        getCategoryUsage(),
        getCategoryRules(),
        getTransactions(),
      ]);
      setCats(c);
      setUsage(u);
      setRules(rl);
      setTxs(t);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorBox message={error} />;
  if (!cats) return <Loading />;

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

  const list = cats!;

  function addCategory() {
    const name = newName.trim();
    if (!name) return setErr("Dê um nome à categoria.");
    const color = PALETTE[list.length % PALETTE.length];
    run(async () => {
      await createCategory(name, color);
      setNewName("");
    });
  }

  function saveEdit(id: string) {
    const name = editName.trim();
    if (!name) return setErr("O nome não pode ficar vazio.");
    run(async () => {
      await updateCategory(id, { name });
      setEditingId(null);
    });
  }

  function doMerge() {
    if (!mergeFrom || !mergeTo) return setErr("Escolha origem e destino.");
    if (mergeFrom === mergeTo) return setErr("Origem e destino têm que ser diferentes.");
    const from = list.find((c) => c.id === mergeFrom)?.name;
    const to = list.find((c) => c.id === mergeTo)?.name;
    if (!window.confirm(`Mover tudo de "${from}" para "${to}" e apagar "${from}"?`)) return;
    run(async () => {
      await mergeCategories(mergeFrom, mergeTo);
      setMergeFrom("");
      setMergeTo("");
    });
  }

  function removeCategory(c: Category) {
    const n = usage.get(c.id) ?? 0;
    const msg =
      n > 0
        ? `Remover "${c.name}"? ${n} transação(ões) ficarão sem categoria.`
        : `Remover "${c.name}"?`;
    if (!window.confirm(msg)) return;
    run(async () => deleteCategory(c.id));
  }

  const catName = (id: string) => list.find((c) => c.id === id)?.name ?? "—";

  function addRule() {
    const text = ruleText.trim();
    if (!text) return setErr("Informe o texto que aparece na descrição.");
    if (!ruleCat) return setErr("Escolha a categoria de destino.");
    run(async () => {
      await createCategoryRule(text, ruleCat);
      setRuleText("");
      setRuleCat("");
    });
  }

  function applyRulesNow() {
    setBusy(true);
    setErr(null);
    setInfo(null);
    applyCategoryRules(rules, txs)
      .then((n) => {
        setInfo(`${n} transação(ões) recategorizada(s).`);
        return load();
      })
      .catch((e) => setErr(e instanceof Error ? e.message : String(e)))
      .finally(() => setBusy(false));
  }

  return (
    <div>
      <PageHeader
        title="Categorias"
        subtitle="Renomeie, mescle e limpe as categorias que vêm do Pluggy"
      />

      {err && (
        <p className="mb-4 border-2 border-critical bg-critical/10 px-2 py-1 text-xs font-bold text-critical">
          {err}
        </p>
      )}
      {info && (
        <p className="mb-4 border-2 border-good bg-good/10 px-2 py-1 text-xs font-bold text-good">
          {info}
        </p>
      )}

      {/* Criar + mesclar */}
      <section className="nb-card mb-6 grid gap-4 p-5 md:grid-cols-2">
        <div>
          <h2 className="mb-2 text-xs font-black uppercase tracking-wide text-muted">
            Nova categoria
          </h2>
          <div className="flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCategory()}
              placeholder="Ex.: Mercado"
              className="nb-input flex-1 px-3 py-2 text-sm"
            />
            <button
              onClick={addCategory}
              disabled={busy}
              className="nb-btn nb-btn-primary px-3 py-2 text-xs"
            >
              Adicionar
            </button>
          </div>
        </div>

        <div>
          <h2 className="mb-2 text-xs font-black uppercase tracking-wide text-muted">
            Mesclar (juntar duplicadas)
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={mergeFrom}
              onChange={(e) => setMergeFrom(e.target.value)}
              className="nb-input flex-1 px-2 py-2 text-sm"
            >
              <option value="">origem…</option>
              {list.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <span className="text-muted">→</span>
            <select
              value={mergeTo}
              onChange={(e) => setMergeTo(e.target.value)}
              className="nb-input flex-1 px-2 py-2 text-sm"
            >
              <option value="">destino…</option>
              {list.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <button
              onClick={doMerge}
              disabled={busy}
              className="nb-btn nb-btn-ghost px-3 py-2 text-xs"
            >
              Mesclar
            </button>
          </div>
        </div>
      </section>

      {/* Regras de categorização automática */}
      <section className="nb-card mb-6 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-black uppercase tracking-wide text-muted">
            Regras automáticas
          </h2>
          <button
            onClick={applyRulesNow}
            disabled={busy || rules.length === 0}
            className="nb-btn nb-btn-ghost px-3 py-1.5 text-xs"
          >
            Aplicar às transações existentes
          </button>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted">Se a descrição contém</span>
          <input
            value={ruleText}
            onChange={(e) => setRuleText(e.target.value)}
            placeholder="ex.: IFOOD"
            className="nb-input w-40 px-3 py-2 text-sm"
          />
          <span className="text-xs font-bold text-muted">→</span>
          <select
            value={ruleCat}
            onChange={(e) => setRuleCat(e.target.value)}
            className="nb-input px-2 py-2 text-sm"
          >
            <option value="">categoria…</option>
            {list.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button onClick={addRule} disabled={busy} className="nb-btn nb-btn-primary px-3 py-2 text-xs">
            Adicionar regra
          </button>
        </div>

        {rules.length === 0 ? (
          <p className="text-xs text-muted">
            Nenhuma regra. Elas são aplicadas em cada sync novo e você pode rodar
            nas transações antigas com o botão acima.
          </p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {rules.map((r) => (
              <div key={r.id} className="flex items-center justify-between border-2 border-hairline px-3 py-1.5 text-sm">
                <span className="text-ink-2">
                  contém <span className="font-bold text-ink">“{r.matchText}”</span> →{" "}
                  <span className="font-bold text-ink">{catName(r.categoryId)}</span>
                </span>
                <button
                  onClick={() => run(async () => deleteCategoryRule(r.id))}
                  disabled={busy}
                  className="nb-btn nb-btn-ghost px-2 py-0.5 text-[10px] text-critical"
                >
                  Remover
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Lista */}
      <section className="nb-card p-5">
        {list.length === 0 ? (
          <p className="py-6 text-center text-sm font-semibold text-muted">
            Nenhuma categoria ainda.
          </p>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {list.map((c) => (
              <li key={c.id} className="border-2 border-hairline p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span
                      className="h-4 w-4 shrink-0 border-2 border-border-strong"
                      style={{ background: `var(${c.seriesVar})` }}
                    />
                    {editingId === c.id ? (
                      <input
                        autoFocus
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveEdit(c.id);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        className="nb-input min-w-0 flex-1 px-2 py-1.5 text-sm"
                      />
                    ) : (
                      <span className="min-w-0 break-words font-bold text-ink">
                        {c.name}
                      </span>
                    )}
                  </div>
                  <span className="nb-chip shrink-0 bg-surface-2 px-1.5 py-0.5 text-[10px] tnum text-ink-2">
                    {usage.get(c.id) ?? 0} tx
                  </span>
                </div>

                <div className="mt-2.5 flex gap-1.5">
                  {editingId === c.id ? (
                    <>
                      <button
                        onClick={() => saveEdit(c.id)}
                        disabled={busy}
                        className="nb-btn nb-btn-primary px-3 py-1.5 text-[11px]"
                      >
                        Salvar
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        disabled={busy}
                        className="nb-btn nb-btn-ghost px-3 py-1.5 text-[11px]"
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setEditingId(c.id);
                          setEditName(c.name);
                          setErr(null);
                        }}
                        disabled={busy}
                        className="nb-btn nb-btn-ghost px-3 py-1.5 text-[11px]"
                      >
                        Renomear
                      </button>
                      <button
                        onClick={() => removeCategory(c)}
                        disabled={busy}
                        className="nb-btn nb-btn-ghost px-3 py-1.5 text-[11px] text-critical"
                      >
                        Remover
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
