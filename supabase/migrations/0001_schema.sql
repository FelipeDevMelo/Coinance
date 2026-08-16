-- ============================================================
-- 0001_schema.sql  —  Tabelas base do Finance MVP
-- Espelha lib/types.ts. RLS ligado: cada usuário só vê os
-- próprios dados. A Edge Function de sync escreve com a
-- service_role (que ignora RLS); o frontend LÊ com a anon key
-- já autenticado, então precisa de login (Supabase Auth).
-- ============================================================

-- Enum de tipo de lançamento (bate com TxType do TypeScript)
do $$ begin
  create type tx_type as enum ('expense', 'income');
exception when duplicate_object then null;
end $$;

-- ---------- accounts ----------
-- Uma conta bancária conectada via Pluggy (Nubank, Inter, BB...).
create table if not exists accounts (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name               text not null,               -- ex.: "Nubank"
  institution        text not null,               -- ex.: "Nu Pagamentos"
  pluggy_item_id     text,                         -- item (conexão) do Pluggy
  pluggy_account_id  text unique,                  -- conta específica no Pluggy
  created_at         timestamptz not null default now()
);

-- ---------- categories ----------
-- Categorias de gasto. Como você escolheu "Categorias do Pluggy",
-- pluggy_category guarda o rótulo cru que o Open Finance devolve
-- (ex.: "Food and drinks") e mapeia pra sua categoria/cor.
create table if not exists categories (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name             text not null,                 -- ex.: "Moradia"
  series_var       text not null default '--series-1', -- cor da paleta validada
  pluggy_category  text,                          -- rótulo cru do Pluggy p/ auto-mapear
  created_at       timestamptz not null default now(),
  unique (user_id, name)
);

-- ---------- transactions ----------
-- Extrato realizado. pluggy_transaction_id é único → upsert idempotente,
-- roda o sync 2x/dia sem duplicar nada.
create table if not exists transactions (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id             uuid not null references accounts(id) on delete cascade,
  category_id            uuid references categories(id) on delete set null,
  date                   date not null,
  description            text not null,
  amount                 numeric(12,2) not null check (amount >= 0), -- sempre positivo; sinal vem de type
  type                   tx_type not null,
  pluggy_transaction_id  text unique,             -- chave de idempotência do sync
  pluggy_category_raw    text,                    -- categoria crua antes do mapeamento
  created_at             timestamptz not null default now()
);

create index if not exists idx_tx_user_date  on transactions (user_id, date desc);
create index if not exists idx_tx_category   on transactions (category_id);
create index if not exists idx_tx_account    on transactions (account_id);

-- ---------- recurring_rules ----------
-- Contas FIXAS cadastradas na mão (você escolheu "Tabela manual").
-- É daqui que a projeção do fluxo de caixa é calculada.
create table if not exists recurring_rules (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id  uuid references categories(id) on delete set null,
  description  text not null,
  amount       numeric(12,2) not null check (amount >= 0),
  type         tx_type not null,
  day_of_month smallint not null check (day_of_month between 1 and 31),
  active       boolean not null default true,     -- desligar sem apagar histórico
  created_at   timestamptz not null default now()
);

create index if not exists idx_rules_user on recurring_rules (user_id) where active;

-- ============================================================
-- RLS — cada usuário isolado nos próprios dados
-- ============================================================
alter table accounts        enable row level security;
alter table categories      enable row level security;
alter table transactions    enable row level security;
alter table recurring_rules enable row level security;

-- Uma policy "dono da linha" por tabela cobre select/insert/update/delete.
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
