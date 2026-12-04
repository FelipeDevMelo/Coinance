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
import { tr } from "@/lib/i18n";

const PALETTE = [
  "--series-1", "--series-2", "--series-3", "--series-4",
  "--series-5", "--series-6", "--series-7", "--series-8",
];

export default function Categories() {
  const [cats, setCats] = useState<Category[] | null>(null);
  const [usage, setUsage] = useState<Map<string, number>>(new Map());
  const [rules, setRules] = useState<CategoryRule[]>([]);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  // create
  const [newName, setNewName] = useState("");
  // inline edit
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  // merge
  const [mergeFrom, setMergeFrom] = useState("");
  const [mergeTo, setMergeTo] = useState("");
  // rule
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
    if (!name) return setErr(tr("Give the category a name.", "Dê um nome à categoria."));
    const color = PALETTE[list.length % PALETTE.length];
    run(async () => {
      await createCategory(name, color);
      setNewName("");
    });
  }

  function saveEdit(id: string) {
    const name = editName.trim();
    if (!name) return setErr(tr("The name cannot be empty.", "O nome não pode ficar vazio."));
    run(async () => {
      await updateCategory(id, { name });
      setEditingId(null);
    });
  }

  function doMerge() {
    if (!mergeFrom || !mergeTo) return setErr(tr("Choose a source and a destination.", "Escolha a origem e o destino."));
    if (mergeFrom === mergeTo) return setErr(tr("Source and destination must be different.", "Origem e destino precisam ser diferentes."));
    const from = list.find((c) => c.id === mergeFrom)?.name;
    const to = list.find((c) => c.id === mergeTo)?.name;
    if (!window.confirm(tr(`Move everything from "${from}" to "${to}" and delete "${from}"?`, `Mover tudo de "${from}" para "${to}" e excluir "${from}"?`))) return;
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
        ? tr(`Delete "${c.name}"? ${n} transaction(s) will become uncategorized.`, `Excluir "${c.name}"? ${n} transação(ões) ficarão sem categoria.`)
        : tr(`Delete "${c.name}"?`, `Excluir "${c.name}"?`);
    if (!window.confirm(msg)) return;
    run(async () => deleteCategory(c.id));
  }

  const catName = (id: string) => list.find((c) => c.id === id)?.name ?? "—";

  function addRule() {
    const text = ruleText.trim();
    if (!text) return setErr(tr("Enter the text that appears in the description.", "Digite o texto que aparece na descrição."));
    if (!ruleCat) return setErr(tr("Choose the destination category.", "Escolha a categoria de destino."));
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
        setInfo(tr(`${n} transaction(s) recategorized.`, `${n} transação(ões) recategorizada(s).`));
        return load();
      })
      .catch((e) => setErr(e instanceof Error ? e.message : String(e)))
      .finally(() => setBusy(false));
  }

  return (
    <div>
      <PageHeader
        title={tr("Categories", "Categorias")}
        subtitle={tr("Rename, merge and clean up your categories", "Renomeie, junte e organize suas categorias")}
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

      {/* Create + merge */}
      <section className="nb-card mb-6 grid gap-4 p-5 md:grid-cols-2">
        <div>
          <h2 className="mb-2 text-xs font-black uppercase tracking-wide text-muted">
            {tr("New category", "Nova categoria")}
          </h2>
          <div className="flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCategory()}
              placeholder={tr("e.g. Groceries", "ex.: Mercado")}
              className="nb-input flex-1 px-3 py-2 text-sm"
            />
            <button
              onClick={addCategory}
              disabled={busy}
              className="nb-btn nb-btn-primary px-3 py-2 text-xs"
            >
              {tr("Add", "Adicionar")}
            </button>
          </div>
        </div>

        <div>
          <h2 className="mb-2 text-xs font-black uppercase tracking-wide text-muted">
            {tr("Merge (combine duplicates)", "Mesclar (juntar duplicadas)")}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={mergeFrom}
              onChange={(e) => setMergeFrom(e.target.value)}
              className="nb-input flex-1 px-2 py-2 text-sm"
            >
              <option value="">{tr("source…", "origem…")}</option>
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
              <option value="">{tr("destination…", "destino…")}</option>
              {list.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <button
              onClick={doMerge}
              disabled={busy}
              className="nb-btn nb-btn-ghost px-3 py-2 text-xs"
            >
              {tr("Merge", "Mesclar")}
            </button>
          </div>
        </div>
      </section>

      {/* Automatic categorization rules */}
      <section className="nb-card mb-6 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-black uppercase tracking-wide text-muted">
            {tr("Automatic rules", "Regras automáticas")}
          </h2>
          <button
            onClick={applyRulesNow}
            disabled={busy || rules.length === 0}
            className="nb-btn nb-btn-ghost px-3 py-1.5 text-xs"
          >
            {tr("Apply to existing transactions", "Aplicar às transações existentes")}
          </button>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted">{tr("If the description contains", "Se a descrição contiver")}</span>
          <input
            value={ruleText}
            onChange={(e) => setRuleText(e.target.value)}
            placeholder={tr("e.g. UBER", "ex.: UBER")}
            className="nb-input w-40 px-3 py-2 text-sm"
          />
          <span className="text-xs font-bold text-muted">→</span>
          <select
            value={ruleCat}
            onChange={(e) => setRuleCat(e.target.value)}
            className="nb-input px-2 py-2 text-sm"
          >
            <option value="">{tr("category…", "categoria…")}</option>
            {list.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button onClick={addRule} disabled={busy} className="nb-btn nb-btn-primary px-3 py-2 text-xs">
            {tr("Add rule", "Adicionar regra")}
          </button>
        </div>

        {rules.length === 0 ? (
          <p className="text-xs text-muted">
            {tr("No rules yet. Create one and apply it to your transactions with the button above.", "Nenhuma regra ainda. Crie uma e aplique às suas transações com o botão acima.")}
          </p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {rules.map((r) => (
              <div key={r.id} className="flex items-center justify-between border-2 border-hairline px-3 py-1.5 text-sm">
                <span className="text-ink-2">
                  {tr("contains", "contém")} <span className="font-bold text-ink">“{r.matchText}”</span> →{" "}
                  <span className="font-bold text-ink">{catName(r.categoryId)}</span>
                </span>
                <button
                  onClick={() => run(async () => deleteCategoryRule(r.id))}
                  disabled={busy}
                  className="nb-btn nb-btn-ghost px-2 py-0.5 text-[10px] text-critical"
                >
                  {tr("Remove", "Remover")}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* List */}
      <section className="nb-card p-5">
        {list.length === 0 ? (
          <p className="py-6 text-center text-sm font-semibold text-muted">
            {tr("No categories yet.", "Nenhuma categoria ainda.")}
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
                        {tr("Save", "Salvar")}
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        disabled={busy}
                        className="nb-btn nb-btn-ghost px-3 py-1.5 text-[11px]"
                      >
                        {tr("Cancel", "Cancelar")}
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
                        {tr("Rename", "Renomear")}
                      </button>
                      <button
                        onClick={() => removeCategory(c)}
                        disabled={busy}
                        className="nb-btn nb-btn-ghost px-3 py-1.5 text-[11px] text-critical"
                      >
                        {tr("Delete", "Excluir")}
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
