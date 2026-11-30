-- ============================================================
-- 0005_installments.sql  —  Installment plans (card purchases split in N payments)
-- Unlike a recurring bill, it has a start and an END (N payments). It enters
-- the forecast only for the remaining months. "Paid" is per competence month,
-- same as recurring bills.
-- ============================================================

create table if not exists installments (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id        uuid references categories(id) on delete set null,
  description        text not null,
  installment_amount numeric(12,2) not null check (installment_amount > 0), -- amount of EACH payment
  installments       smallint not null check (installments between 1 and 360), -- number of payments
  start_month        date not null,   -- first day of the month of the first payment (YYYY-MM-01)
  created_at         timestamptz not null default now()
);

create index if not exists idx_installments_user on installments (user_id);

alter table installments enable row level security;
drop policy if exists own_rows on installments;
create policy own_rows on installments
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Payment of an installment in a month (same model as recurring_payments).
create table if not exists installment_payments (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  installment_id    uuid not null references installments(id) on delete cascade,
  competence_month  date not null,
  paid_at           timestamptz not null default now(),
  unique (installment_id, competence_month)
);

create index if not exists idx_inst_payments_user_month
  on installment_payments (user_id, competence_month);

alter table installment_payments enable row level security;
drop policy if exists own_rows on installment_payments;
create policy own_rows on installment_payments
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
