import { supabase } from "./supabase";
import type {
  Account,
  Category,
  Transaction,
  RecurringRule,
  RecurringRuleInput,
  Installment,
  InstallmentInput,
  Budget,
  Goal,
  CategoryRule,
  CategorySlice,
  MonthPoint,
} from "./types";

// Camada de acesso a dados. Cada função devolve os tipos de types.ts já
// prontos — as telas não sabem que existe Supabase por trás.
// Postgres `numeric` volta como string no supabase-js → Number() aqui.

function client() {
  if (!supabase) {
    throw new Error(
      "Supabase não configurado. Preencha .env.local com NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }
  return supabase;
}

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await client()
    .from("categories")
    .select("id,name,series_var")
    .order("name");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    seriesVar: r.series_var,
  }));
}

export async function getAccounts(): Promise<Account[]> {
  const { data, error } = await client()
    .from("accounts")
    .select("id,name,institution");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    institution: r.institution,
  }));
}

export async function getTransactions(): Promise<Transaction[]> {
  const { data, error } = await client()
    .from("transactions")
    .select("id,account_id,category_id,date,description,amount,type,is_transfer")
    .order("date", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    accountId: r.account_id,
    categoryId: r.category_id,
    date: r.date,
    description: r.description,
    amount: Number(r.amount),
    type: r.type,
    isTransfer: r.is_transfer ?? false,
  }));
}

// Marca/desmarca uma transação como transferência interna (fora dos totais).
export async function setTransactionTransfer(
  txId: string,
  isTransfer: boolean
): Promise<void> {
  const { error } = await client()
    .from("transactions")
    .update({ is_transfer: isTransfer })
    .eq("id", txId);
  if (error) throw error;
}

export async function getRecurringRules(): Promise<RecurringRule[]> {
  const { data, error } = await client()
    .from("recurring_rules")
    .select("id,category_id,description,amount,type,day_of_month,goal_id")
    .eq("active", true)
    .order("day_of_month");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    categoryId: r.category_id,
    description: r.description,
    amount: Number(r.amount),
    type: r.type,
    dayOfMonth: r.day_of_month,
    goalId: r.goal_id,
  }));
}

// ---------- Mutações das fixas (CRUD) ----------

function ruleRow(input: RecurringRuleInput) {
  return {
    description: input.description,
    amount: input.amount,
    type: input.type,
    day_of_month: input.dayOfMonth,
    category_id: input.categoryId,
    goal_id: input.goalId,
  };
}

export async function createRule(input: RecurringRuleInput): Promise<void> {
  // user_id vem do DEFAULT auth.uid() no Postgres (contexto do JWT).
  const { error } = await client().from("recurring_rules").insert(ruleRow(input));
  if (error) throw error;
}

export async function updateRule(
  id: string,
  input: RecurringRuleInput
): Promise<void> {
  const { error } = await client()
    .from("recurring_rules")
    .update(ruleRow(input))
    .eq("id", id);
  if (error) throw error;
}

export async function deleteRule(id: string): Promise<void> {
  const { error } = await client().from("recurring_rules").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Pagamentos das fixas (marcar como pago no mês) ----------

/** 1º dia do mês corrente em "YYYY-MM-01" (competência). */
export function currentCompetence(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

/** IDs das fixas já quitadas no mês informado. */
export async function getPaidRuleIds(
  month: string = currentCompetence()
): Promise<Set<string>> {
  const { data, error } = await client()
    .from("recurring_payments")
    .select("rule_id")
    .eq("competence_month", month);
  if (error) throw error;
  return new Set((data ?? []).map((r) => r.rule_id));
}

/** Marca/desmarca uma fixa como paga no mês (upsert idempotente / delete). */
export async function setPaid(
  ruleId: string,
  paid: boolean,
  month: string = currentCompetence()
): Promise<void> {
  const table = client().from("recurring_payments");
  if (paid) {
    const { error } = await table.upsert(
      { rule_id: ruleId, competence_month: month },
      { onConflict: "rule_id,competence_month" }
    );
    if (error) throw error;
  } else {
    const { error } = await table
      .delete()
      .eq("rule_id", ruleId)
      .eq("competence_month", month);
    if (error) throw error;
  }
}

// ---------- Parcelamentos (CRUD) ----------

function installmentRow(input: InstallmentInput) {
  return {
    description: input.description,
    installment_amount: input.amount,
    installments: input.installments,
    start_month: input.startMonth,
    category_id: input.categoryId,
  };
}

export async function getInstallments(): Promise<Installment[]> {
  const { data, error } = await client()
    .from("installments")
    .select("id,description,installment_amount,installments,start_month,category_id")
    .order("start_month", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    description: r.description,
    amount: Number(r.installment_amount),
    installments: r.installments,
    startMonth: r.start_month,
    categoryId: r.category_id,
  }));
}

export async function createInstallment(input: InstallmentInput): Promise<void> {
  const { error } = await client()
    .from("installments")
    .insert(installmentRow(input));
  if (error) throw error;
}

export async function updateInstallment(
  id: string,
  input: InstallmentInput
): Promise<void> {
  const { error } = await client()
    .from("installments")
    .update(installmentRow(input))
    .eq("id", id);
  if (error) throw error;
}

export async function deleteInstallment(id: string): Promise<void> {
  const { error } = await client().from("installments").delete().eq("id", id);
  if (error) throw error;
}

export async function getPaidInstallmentIds(
  month: string = currentCompetence()
): Promise<Set<string>> {
  const { data, error } = await client()
    .from("installment_payments")
    .select("installment_id")
    .eq("competence_month", month);
  if (error) throw error;
  return new Set((data ?? []).map((r) => r.installment_id));
}

export async function setInstallmentPaid(
  installmentId: string,
  paid: boolean,
  month: string = currentCompetence()
): Promise<void> {
  const table = client().from("installment_payments");
  if (paid) {
    const { error } = await table.upsert(
      { installment_id: installmentId, competence_month: month },
      { onConflict: "installment_id,competence_month" }
    );
    if (error) throw error;
  } else {
    const { error } = await table
      .delete()
      .eq("installment_id", installmentId)
      .eq("competence_month", month);
    if (error) throw error;
  }
}

// ---------- Categorias (gestão) ----------

export async function createCategory(
  name: string,
  seriesVar: string
): Promise<void> {
  const { error } = await client()
    .from("categories")
    .insert({ name, series_var: seriesVar });
  if (error) throw error;
}

export async function updateCategory(
  id: string,
  patch: { name?: string; seriesVar?: string }
): Promise<void> {
  const row: Record<string, string> = {};
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.seriesVar !== undefined) row.series_var = patch.seriesVar;
  const { error } = await client().from("categories").update(row).eq("id", id);
  if (error) throw error;
}

// Remove a categoria. Os FKs são ON DELETE SET NULL → transações/fixas/parcelas
// ficam "sem categoria" (não são apagadas).
export async function deleteCategory(id: string): Promise<void> {
  const { error } = await client().from("categories").delete().eq("id", id);
  if (error) throw error;
}

// Mescla `fromId` em `toId`: move tudo que aponta pra origem e apaga a origem.
export async function mergeCategories(
  fromId: string,
  toId: string
): Promise<void> {
  const c = client();
  for (const table of ["transactions", "recurring_rules", "installments"]) {
    const { error } = await c
      .from(table)
      .update({ category_id: toId })
      .eq("category_id", fromId);
    if (error) throw error;
  }
  const { error } = await c.from("categories").delete().eq("id", fromId);
  if (error) throw error;
}

// Recategoriza uma transação (usado na tela Transações).
export async function updateTransactionCategory(
  txId: string,
  categoryId: string | null
): Promise<void> {
  const { error } = await client()
    .from("transactions")
    .update({ category_id: categoryId })
    .eq("id", txId);
  if (error) throw error;
}

// Contagem de transações por categoria (pra ajudar a decidir o que mesclar).
export async function getCategoryUsage(): Promise<Map<string, number>> {
  const { data, error } = await client()
    .from("transactions")
    .select("category_id");
  if (error) throw error;
  const map = new Map<string, number>();
  for (const r of data ?? []) {
    if (r.category_id) map.set(r.category_id, (map.get(r.category_id) ?? 0) + 1);
  }
  return map;
}

// ---------- Orçamentos ----------

export async function getBudgets(): Promise<Budget[]> {
  const { data, error } = await client()
    .from("budgets")
    .select("id,category_id,monthly_limit");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    categoryId: r.category_id,
    monthlyLimit: Number(r.monthly_limit),
  }));
}

// Cria ou atualiza o orçamento de uma categoria (1 por categoria).
export async function upsertBudget(
  categoryId: string,
  monthlyLimit: number
): Promise<void> {
  const { error } = await client()
    .from("budgets")
    .upsert(
      { category_id: categoryId, monthly_limit: monthlyLimit },
      { onConflict: "user_id,category_id" }
    );
  if (error) throw error;
}

export async function deleteBudget(id: string): Promise<void> {
  const { error } = await client().from("budgets").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Metas ----------

export async function getGoals(): Promise<Goal[]> {
  const { data, error } = await client()
    .from("goals")
    .select("id,name,target_amount,current_amount")
    .order("created_at");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    target: Number(r.target_amount),
    current: Number(r.current_amount),
  }));
}

export async function createGoal(
  name: string,
  target: number,
  current: number
): Promise<void> {
  const { error } = await client()
    .from("goals")
    .insert({ name, target_amount: target, current_amount: current });
  if (error) throw error;
}

export async function updateGoal(
  id: string,
  patch: { name?: string; target?: number; current?: number }
): Promise<void> {
  const row: Record<string, string | number> = {};
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.target !== undefined) row.target_amount = patch.target;
  if (patch.current !== undefined) row.current_amount = patch.current;
  const { error } = await client().from("goals").update(row).eq("id", id);
  if (error) throw error;
}

export async function deleteGoal(id: string): Promise<void> {
  const { error } = await client().from("goals").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Regras de categorização ----------

export async function getCategoryRules(): Promise<CategoryRule[]> {
  const { data, error } = await client()
    .from("category_rules")
    .select("id,match_text,category_id")
    .order("created_at");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    matchText: r.match_text,
    categoryId: r.category_id,
  }));
}

export async function createCategoryRule(
  matchText: string,
  categoryId: string
): Promise<void> {
  const { error } = await client()
    .from("category_rules")
    .insert({ match_text: matchText, category_id: categoryId });
  if (error) throw error;
}

export async function deleteCategoryRule(id: string): Promise<void> {
  const { error } = await client().from("category_rules").delete().eq("id", id);
  if (error) throw error;
}

// Aplica as regras às transações já existentes (retroativo). Retorna quantas mudaram.
export async function applyCategoryRules(
  rules: CategoryRule[],
  transactions: Transaction[]
): Promise<number> {
  const c = client();
  let changed = 0;
  for (const t of transactions) {
    const desc = t.description.toLowerCase();
    const hit = rules.find((r) => desc.includes(r.matchText.toLowerCase()));
    if (hit && hit.categoryId !== t.categoryId) {
      const { error } = await c
        .from("transactions")
        .update({ category_id: hit.categoryId })
        .eq("id", t.id);
      if (error) throw error;
      changed++;
    }
  }
  return changed;
}

// Agregados vindos das views — colunas já em camelCase (ver 0002_views.sql).
export async function getCategorySlices(): Promise<CategorySlice[]> {
  const { data, error } = await client()
    .from("v_gastos_por_categoria")
    .select("*");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    categoryId: r.categoryId,
    name: r.name,
    seriesVar: r.seriesVar,
    total: Number(r.total),
  }));
}

export async function getProjection(): Promise<MonthPoint[]> {
  const { data, error } = await client().from("v_projecao_fixas").select("*");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    month: r.month,
    label: r.label,
    realized: Number(r.realized),
    projected: Number(r.projected),
    isFuture: r.isFuture,
  }));
}
