// Modelo de dados espelhando o schema futuro do Supabase.
// Enquanto o backend não existe, lib/mock.ts preenche esses tipos.

export type TxType = "expense" | "income";

export interface Account {
  id: string;
  name: string; // ex.: "Nubank"
  institution: string;
}

export interface Category {
  id: string;
  name: string; // ex.: "Moradia"
  seriesVar: string; // CSS var da paleta validada, ex.: "--series-1"
}

export interface Transaction {
  id: string;
  accountId: string;
  date: string; // ISO "YYYY-MM-DD"
  description: string;
  amount: number; // sempre positivo; o sinal vem de `type`
  type: TxType;
  categoryId: string;
  isTransfer: boolean; // transferência interna → fora dos totais/gráficos
}

// Regra de recorrência = despesa/receita FIXA. É daqui que sai a projeção.
export interface RecurringRule {
  id: string;
  description: string;
  amount: number;
  type: TxType;
  dayOfMonth: number; // dia em que cai todo mês
  categoryId: string;
  goalId: string | null; // meta que essa fixa alimenta ao ser marcada paga
}

// Campos editáveis de uma fixa (form de criar/editar).
export interface RecurringRuleInput {
  description: string;
  amount: number;
  type: TxType;
  dayOfMonth: number;
  categoryId: string | null;
  goalId: string | null;
}

// Parcelamento (compra no cartão em Nx). Finito: entra na projeção só
// enquanto faltam parcelas.
export interface Installment {
  id: string;
  description: string;
  amount: number; // valor de CADA parcela
  installments: number; // nº total de parcelas
  startMonth: string; // "YYYY-MM-01" — mês da 1ª parcela
  categoryId: string | null;
}

export interface InstallmentInput {
  description: string;
  amount: number;
  installments: number;
  startMonth: string; // "YYYY-MM-01"
  categoryId: string | null;
}

// Orçamento mensal de uma categoria.
export interface Budget {
  id: string;
  categoryId: string;
  monthlyLimit: number;
}

// Meta financeira (ex.: reserva de emergência).
export interface Goal {
  id: string;
  name: string;
  target: number;
  current: number;
}

// Regra de categorização: descrição contém `matchText` → categoria.
export interface CategoryRule {
  id: string;
  matchText: string;
  categoryId: string;
}

// Formatos agregados que as telas consomem
export interface CategorySlice {
  categoryId: string;
  name: string;
  seriesVar: string;
  total: number;
}

export interface MonthPoint {
  month: string; // "2026-03"
  label: string; // "Mar"
  realized: number; // fluxo já realizado no mês
  projected: number; // projeção das fixas (meses futuros)
  isFuture: boolean;
}
