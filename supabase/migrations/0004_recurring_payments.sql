-- ============================================================
-- 0004_recurring_payments.sql
-- "Mark recurring bill as paid" is state PER MONTH (competence), not a
-- boolean on the rule — otherwise rent paid in July would show as paid
-- forever. Each row = one recurring bill settled in a specific month.
-- ============================================================

create table if not exists recurring_payments (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  rule_id           uuid not null references recurring_rules(id) on delete cascade,
  competence_month  date not null,   -- first day of the competence month (YYYY-MM-01)
  paid_at           timestamptz not null default now(),
  unique (rule_id, competence_month) -- idempotent: marking twice doesn't duplicate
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
