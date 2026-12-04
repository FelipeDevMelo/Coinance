import type {
  Transaction,
  Category,
  RecurringRule,
  Installment,
  CategorySlice,
  MonthPoint,
} from "./types";
import { locale, monthShort } from "./i18n";

// Amounts are always BRL; the number format follows the chosen language.
export const BRL = {
  format: (value: number) =>
    new Intl.NumberFormat(locale(), { style: "currency", currency: "BRL" }).format(value),
};

/** Expenses summed per category — feeds the "where my money goes" chart. */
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

/** Monthly KPIs: income, expenses and balance. */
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

/** Net monthly amount of a set of recurring rules (income - expenses). */
function netOfRules(rules: RecurringRule[]): number {
  return rules.reduce(
    (acc, r) => acc + (r.type === "income" ? r.amount : -r.amount),
    0
  );
}

/**
 * Cash flow: current month (realized) + N months ahead projected from the
 * recurring rules only. The projection is virtual — no future transaction
 * is stored.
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
      label: monthShort(mm),
      realized: i === 0 ? realizedNet : 0,
      projected: i === 0 ? 0 : fixedNet,
      isFuture: i > 0,
    });
  }
  return points;
}

/** Monthly total committed to recurring rules (the spending "floor"). */
export function fixedMonthlyLoad(rules: RecurringRule[]) {
  const income = rules.filter((r) => r.type === "income").reduce((a, r) => a + r.amount, 0);
  const expense = rules.filter((r) => r.type === "expense").reduce((a, r) => a + r.amount, 0);
  return { income, expense, net: income - expense };
}

// ---------- Budget / trend ----------

/** "YYYY-MM" of the current month. */
export function currentYM(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Expenses per category in a "YYYY-MM" month → Map(categoryId → total). */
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

/** Income/expenses for the last N months (including the current one). */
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
    out.push({ month: ym, label: monthShort(d.getMonth()), income, expense });
  }
  return out;
}

// ---------- Installments ----------

/** Difference in months between two "YYYY-MM..." values (to - from). */
export function monthDiff(fromYM: string, toYM: string): number {
  const [fy, fm] = fromYM.slice(0, 7).split("-").map(Number);
  const [ty, tm] = toYM.slice(0, 7).split("-").map(Number);
  return (ty - fy) * 12 + (tm - fm);
}

/** True if a payment falls in the given "YYYY-MM" month. */
export function installmentActiveInMonth(inst: Installment, ym: string): boolean {
  const d = monthDiff(inst.startMonth, ym);
  return d >= 0 && d <= inst.installments - 1;
}

/**
 * Status of an installment plan in the reference month.
 * "Remaining" model: PAST payments were already charged to the card (counted
 * as paid); the CURRENT month's payment only counts as due if `currentPaid`
 * is false; FUTURE ones always count. Marking this month's payment as paid
 * removes it from the remaining total.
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

  // Strictly future payments (after the reference month).
  const future = notStarted
    ? inst.installments
    : Math.max(inst.installments - current, 0);
  // + this month's payment, if active and not yet paid.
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
 * Adds active installment payments to the FUTURE months of the forecast
 * (as expenses). The current month is untouched — the real spending already
 * comes from the Pluggy statement, which avoids double-counting a payment.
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
