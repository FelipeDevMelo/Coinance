// Data model mirroring the Supabase schema.

export type TxType = "expense" | "income";

export interface Account {
  id: string;
  name: string; // e.g. "Nubank"
  institution: string;
}

export interface Category {
  id: string;
  name: string; // e.g. "Housing"
  seriesVar: string; // CSS var from the validated palette, e.g. "--series-1"
}

export interface Transaction {
  id: string;
  accountId: string;
  date: string; // ISO "YYYY-MM-DD"
  description: string;
  amount: number; // always positive; the sign comes from `type`
  type: TxType;
  categoryId: string;
  isTransfer: boolean; // internal transfer → excluded from totals/charts
  isManual: boolean; // typed by hand (not synced) → editable
}

// Editable fields of a manual transaction.
export interface TransactionInput {
  date: string; // ISO "YYYY-MM-DD"
  description: string;
  amount: number;
  type: TxType;
  categoryId: string | null;
}

// Recurring rule = fixed monthly income/expense. The forecast is built from these.
export interface RecurringRule {
  id: string;
  description: string;
  amount: number;
  type: TxType;
  dayOfMonth: number; // day of the month it falls on
  categoryId: string;
  goalId: string | null; // goal this rule feeds when marked as paid
}

// Editable fields of a recurring rule (create/edit form).
export interface RecurringRuleInput {
  description: string;
  amount: number;
  type: TxType;
  dayOfMonth: number;
  categoryId: string | null;
  goalId: string | null;
}

// Installment plan (card purchase split in N payments). Finite: it only
// enters the forecast while payments remain.
export interface Installment {
  id: string;
  description: string;
  amount: number; // amount of EACH payment
  installments: number; // total number of payments
  startMonth: string; // "YYYY-MM-01" — month of the first payment
  categoryId: string | null;
}

export interface InstallmentInput {
  description: string;
  amount: number;
  installments: number;
  startMonth: string; // "YYYY-MM-01"
  categoryId: string | null;
}

// Monthly budget for a category.
export interface Budget {
  id: string;
  categoryId: string;
  monthlyLimit: number;
}

// Savings goal (e.g. emergency fund).
export interface Goal {
  id: string;
  name: string;
  target: number;
  current: number;
}

// Categorization rule: description contains `matchText` → category.
export interface CategoryRule {
  id: string;
  matchText: string;
  categoryId: string;
}

// Aggregated shapes consumed by the screens
export interface CategorySlice {
  categoryId: string;
  name: string;
  seriesVar: string;
  total: number;
}

export interface MonthPoint {
  month: string; // "2026-03"
  label: string; // "Mar"
  realized: number; // cash flow already realized this month
  projected: number; // forecast from recurring rules (future months)
  isFuture: boolean;
}
