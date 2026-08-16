-- ============================================================
-- 0005_installments.sql  —  Parcelamentos (compras no cartão em Nx)
-- Diferente de fixa: tem começo e FIM (N parcelas). Entra na projeção
-- só nos meses que ainda faltam. "Pago" é por competência, igual às fixas.
-- ============================================================

create table if not exists installments (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id        uuid references categories(id) on delete set null,
  description        text not null,
  installment_amount numeric(12,2) not null check (installment_amount > 0), -- valor de CADA parcela
  installments       smallint not null check (installments between 1 and 360), -- nº de parcelas
  start_month        date not null,   -- 1º dia do mês da 1ª parcela (YYYY-MM-01)
  created_at         timestamptz not null default now()
);

create index if not exists idx_installments_user on installments (user_id);

alter table installments enable row level security;
drop policy if exists own_rows on installments;
create policy own_rows on installments
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Pagamento de uma parcela num mês (mesmo modelo de recurring_payments).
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
