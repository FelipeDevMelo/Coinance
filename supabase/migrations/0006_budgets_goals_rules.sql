-- ============================================================
-- 0006_budgets_goals_rules.sql
-- Orçamento por categoria, metas (reserva) e regras de categorização.
-- ============================================================

-- ---------- budgets: teto mensal por categoria ----------
create table if not exists budgets (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id  uuid not null references categories(id) on delete cascade,
  monthly_limit numeric(12,2) not null check (monthly_limit >= 0),
  created_at   timestamptz not null default now(),
  unique (user_id, category_id)   -- um orçamento por categoria
);
create index if not exists idx_budgets_user on budgets (user_id);

alter table budgets enable row level security;
drop policy if exists own_rows on budgets;
create policy own_rows on budgets
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- goals: metas (ex.: reserva de emergência) ----------
create table if not exists goals (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name           text not null,
  target_amount  numeric(12,2) not null check (target_amount > 0),
  current_amount numeric(12,2) not null default 0 check (current_amount >= 0),
  created_at     timestamptz not null default now()
);
create index if not exists idx_goals_user on goals (user_id);

alter table goals enable row level security;
drop policy if exists own_rows on goals;
create policy own_rows on goals
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- category_rules: "descrição contém X → categoria Y" ----------
create table if not exists category_rules (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  match_text   text not null,   -- substring (case-insensitive) na descrição
  category_id  uuid not null references categories(id) on delete cascade,
  created_at   timestamptz not null default now()
);
create index if not exists idx_rules_user on category_rules (user_id);

alter table category_rules enable row level security;
drop policy if exists own_rows on category_rules;
create policy own_rows on category_rules
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
