-- ============================================================
-- 0001_schema.sql  —  Base tables for Coinance
-- Mirrors lib/types.ts. RLS is on: each user only sees their
-- own data. The sync Edge Function writes with the
-- service_role (which bypasses RLS); the frontend READS with the
-- anon key while authenticated, so it requires login (Supabase Auth).
-- ============================================================

-- Transaction type enum (matches TxType in TypeScript)
do $$ begin
  create type tx_type as enum ('expense', 'income');
exception when duplicate_object then null;
end $$;

-- ---------- accounts ----------
-- A bank account connected through Pluggy (Nubank, Inter, BB...).
create table if not exists accounts (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name               text not null,               -- e.g. "Nubank"
  institution        text not null,               -- e.g. "Nu Pagamentos"
  pluggy_item_id     text,                         -- Pluggy item (connection)
  pluggy_account_id  text unique,                  -- specific account in Pluggy
  created_at         timestamptz not null default now()
);

-- ---------- categories ----------
-- Spending categories. pluggy_category stores the raw label that
-- Open Finance returns (e.g. "Food and drinks") and maps it to your
-- category/color.
create table if not exists categories (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name             text not null,                 -- e.g. "Housing"
  series_var       text not null default '--series-1', -- color from the validated palette
  pluggy_category  text,                          -- raw Pluggy label for auto-mapping
  created_at       timestamptz not null default now(),
  unique (user_id, name)
);

-- ---------- transactions ----------
-- Realized statement. pluggy_transaction_id is unique → idempotent upsert,
-- so the sync can run twice a day without duplicating anything.
create table if not exists transactions (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id             uuid not null references accounts(id) on delete cascade,
  category_id            uuid references categories(id) on delete set null,
  date                   date not null,
  description            text not null,
  amount                 numeric(12,2) not null check (amount >= 0), -- always positive; sign comes from type
  type                   tx_type not null,
  pluggy_transaction_id  text unique,             -- sync idempotency key
  pluggy_category_raw    text,                    -- raw category before mapping
  created_at             timestamptz not null default now()
);

create index if not exists idx_tx_user_date  on transactions (user_id, date desc);
create index if not exists idx_tx_category   on transactions (category_id);
create index if not exists idx_tx_account    on transactions (account_id);

-- ---------- recurring_rules ----------
-- RECURRING bills entered by hand.
-- The cash-flow forecast is computed from these.
create table if not exists recurring_rules (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id  uuid references categories(id) on delete set null,
  description  text not null,
  amount       numeric(12,2) not null check (amount >= 0),
  type         tx_type not null,
  day_of_month smallint not null check (day_of_month between 1 and 31),
  active       boolean not null default true,     -- disable without deleting history
  created_at   timestamptz not null default now()
);

create index if not exists idx_rules_user on recurring_rules (user_id) where active;

-- ============================================================
-- RLS — each user isolated to their own data
-- ============================================================
alter table accounts        enable row level security;
alter table categories      enable row level security;
alter table transactions    enable row level security;
alter table recurring_rules enable row level security;

-- One "row owner" policy per table covers select/insert/update/delete.
do $$
declare t text;
begin
  foreach t in array array['accounts','categories','transactions','recurring_rules']
  loop
    execute format('drop policy if exists own_rows on %I', t);
    execute format($f$
      create policy own_rows on %I
      for all
      to authenticated
      using (user_id = auth.uid())
      with check (user_id = auth.uid())
    $f$, t);
  end loop;
end $$;
