-- ============================================================
-- 0004_recurring_payments.sql
-- "Marcar fixa como paga" é um estado POR MÊS (competência), não um
-- booleano na regra — senão o aluguel pago em julho apareceria pago
-- pra sempre. Cada linha = uma fixa quitada num mês específico.
-- ============================================================

create table if not exists recurring_payments (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  rule_id           uuid not null references recurring_rules(id) on delete cascade,
  competence_month  date not null,   -- 1º dia do mês de competência (YYYY-MM-01)
  paid_at           timestamptz not null default now(),
  unique (rule_id, competence_month) -- idempotente: marcar 2x não duplica
);

create index if not exists idx_payments_user_month
  on recurring_payments (user_id, competence_month);

alter table recurring_payments enable row level security;

drop policy if exists own_rows on recurring_payments;
create policy own_rows on recurring_payments
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
