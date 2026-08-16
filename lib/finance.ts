import type {
  Transaction,
  Category,
  RecurringRule,
  Installment,
  CategorySlice,
  MonthPoint,
} from "./types";

export const BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const MES_LABEL = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/** Soma de despesas agrupada por categoria — alimenta o gráfico "onde gasto". */
export function spendingByCategory(
  transactions: Transaction[],
  categories: Category[]
): CategorySlice[] {
  const byId = new Map<string, number>();
  for (const t of transactions) {
    if (t.type !== "expense" || t.isTransfer) continue;
    byId.set(t.categoryId, (byId.get(t.categoryId) ?? 0) + t.amount);
  }
  return categories
    .map((c) => ({
      categoryId: c.id,
      name: c.name,
      seriesVar: c.seriesVar,
      total: byId.get(c.id) ?? 0,
    }))
    .filter((s) => s.total > 0)
    .sort((a, b) => b.total - a.total);
}

/** KPIs do mês: receita, despesa e saldo. */
export function monthlyTotals(transactions: Transaction[]) {
  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    if (t.isTransfer) continue;
    if (t.type === "income") income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, balance: income - expense };
}

/** Saldo líquido mensal de um conjunto de fixas (receitas - despesas). */
function netOfRules(rules: RecurringRule[]): number {
  return rules.reduce(
    (acc, r) => acc + (r.type === "income" ? r.amount : -r.amount),
    0
  );
}

/**
 * Fluxo de caixa: mês atual (realizado) + N meses à frente projetados só
 * com as regras fixas. A projeção é virtual — não grava transação futura,
 * exatamente como a view v_projecao_fixas fará no Postgres.
 */
export function cashflowProjection(
  transactions: Transaction[],
  rules: RecurringRule[],
  baseMonth: string, // "2026-03"
  monthsAhead = 6
): MonthPoint[] {
  const [y, m] = baseMonth.split("-").map(Number);
  const realizedNet = monthlyTotals(transactions).balance;
  const fixedNet = netOfRules(rules);

  const points: MonthPoint[] = [];
  for (let i = 0; i <= monthsAhead; i++) {
    const date = new Date(y, m - 1 + i, 1);
    const mm = date.getMonth();
    const yy = date.getFullYear();
    points.push({
      month: `${yy}-${String(mm + 1).padStart(2, "0")}`,
      label: MES_LABEL[mm],
      realized: i === 0 ? realizedNet : 0,
      projected: i === 0 ? 0 : fixedNet,
      isFuture: i > 0,
    });
  }
  return points;
}

/** Total mensal comprometido com fixas (o "piso" de gasto). */
export function fixedMonthlyLoad(rules: RecurringRule[]) {
  const income = rules.filter((r) => r.type === "income").reduce((a, r) => a + r.amount, 0);
  const expense = rules.filter((r) => r.type === "expense").reduce((a, r) => a + r.amount, 0);
  return { income, expense, net: income - expense };
}

// ---------- Orçamento / tendência ----------

/** "YYYY-MM" do mês corrente. */
export function currentYM(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Despesa por categoria num mês "YYYY-MM" → Map(categoryId → total). */
export function expenseByCategory(
  transactions: Transaction[],
  ym: string
): Map<string, number> {
  const m = new Map<string, number>();
  for (const t of transactions) {
    if (t.type !== "expense" || t.isTransfer || !t.date.startsWith(ym)) continue;
    m.set(t.categoryId, (m.get(t.categoryId) ?? 0) + t.amount);
  }
  return m;
}

export interface TrendPoint {
  month: string; // "YYYY-MM"
  label: string; // "Jul"
  income: number;
  expense: number;
}

/** Receita/despesa dos últimos N meses (inclui o corrente). */
export function monthlyTrend(
  transactions: Transaction[],
  months = 6
): TrendPoint[] {
  const now = new Date();
  const out: TrendPoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    let income = 0;
    let expense = 0;
    for (const t of transactions) {
      if (t.isTransfer || !t.date.startsWith(ym)) continue;
      if (t.type === "income") income += t.amount;
      else expense += t.amount;
    }
    out.push({ month: ym, label: MES_LABEL[d.getMonth()], income, expense });
  }
  return out;
}

// ---------- Parcelamentos ----------

/** Diferença em meses entre dois "YYYY-MM..." (to - from). */
export function monthDiff(fromYM: string, toYM: string): number {
  const [fy, fm] = fromYM.slice(0, 7).split("-").map(Number);
  const [ty, tm] = toYM.slice(0, 7).split("-").map(Number);
  return (ty - fy) * 12 + (tm - fm);
}

/** True se uma parcela cai no mês "YYYY-MM" informado. */
export function installmentActiveInMonth(inst: Installment, ym: string): boolean {
  const d = monthDiff(inst.startMonth, ym);
  return d >= 0 && d <= inst.installments - 1;
}

/**
 * Status de um parcelamento no mês de referência.
 * Modelo do "restante": parcelas PASSADAS já foram cobradas no cartão (contam
 * como pagas); a parcela do MÊS ATUAL só conta como a pagar se `currentPaid`
 * for false; as FUTURAS sempre contam. Assim marcar a parcela do mês como paga
 * a tira do restante.
 */
export function installmentStatus(
  inst: Installment,
  refYM: string,
  currentPaid = false
) {
  const current = monthDiff(inst.startMonth, refYM) + 1; // 1-based
  const notStarted = current < 1;
  const finished = current > inst.installments;
  const activeThisMonth = current >= 1 && current <= inst.installments;

  // Parcelas estritamente futuras (depois do mês de referência).
  const future = notStarted
    ? inst.installments
    : Math.max(inst.installments - current, 0);
  // + a do mês atual, se ativa e ainda não paga.
  const remaining = future + (activeThisMonth && !currentPaid ? 1 : 0);

  return {
    current,
    remaining,
    remainingAmount: remaining * inst.amount,
    notStarted,
    finished,
    activeThisMonth,
  };
}

/**
 * Soma as parcelas ativas aos meses FUTUROS da projeção (como despesa).
 * Não mexe no mês corrente — lá o gasto real já vem do extrato do Pluggy,
 * evitando contar a mesma parcela duas vezes.
 */
export function mergeInstallments(
  points: MonthPoint[],
  installments: Installment[]
): MonthPoint[] {
  return points.map((p) => {
    if (!p.isFuture) return p;
    const extra = installments
      .filter((i) => installmentActiveInMonth(i, p.month))
      .reduce((a, i) => a + i.amount, 0);
    return { ...p, projected: p.projected - extra };
  });
}
