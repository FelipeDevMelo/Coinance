-- ============================================================
-- 0008_transfers.sql  —  Internal transfers
-- Marking a transaction as a "transfer" (paying a card bill, moving money
-- to savings, moving between your own accounts) → it does NOT count as
-- income/expense nor enter the donut/trend. Avoids double-counting.
-- ============================================================

alter table transactions
  add column if not exists is_transfer boolean not null default false;

create index if not exists idx_tx_transfer on transactions (user_id, is_transfer);

-- ---------- recreate v_spending_by_category (excludes transfers) ----------
create or replace view v_spending_by_category
with (security_invoker = on) as
select
  c.id                          as "categoryId",
  c.name                        as "name",
  c.series_var                  as "seriesVar",
  coalesce(sum(t.amount), 0)::numeric(12,2) as "total"
from categories c
join transactions t
  on  t.category_id = c.id
  and t.type = 'expense'
  and t.is_transfer = false
  and date_trunc('month', t.date) = date_trunc('month', now())
group by c.id, c.name, c.series_var
having coalesce(sum(t.amount), 0) > 0
order by "total" desc;

-- ---------- recreate v_recurring_projection (realized excludes transfers) ----------
create or replace view v_recurring_projection
with (security_invoker = on) as
with base as (
  select date_trunc('month', now())::date as base_month
),
realized as (
  select coalesce(sum(case when t.type = 'income' then t.amount else -t.amount end), 0) as net
  from transactions t, base b
  where date_trunc('month', t.date) = b.base_month
    and t.is_transfer = false
),
fixed as (
  select coalesce(sum(case when r.type = 'income' then r.amount else -r.amount end), 0) as net
  from recurring_rules r
  where r.active
),
months as (
  select generate_series(0, 6) as i
)
select
  to_char(b.base_month + (m.i || ' month')::interval, 'YYYY-MM')            as "month",
  (array['Jan','Feb','Mar','Apr','May','Jun',
         'Jul','Aug','Sep','Oct','Nov','Dec'])[
     extract(month from b.base_month + (m.i || ' month')::interval)::int]   as "label",
  (case when m.i = 0 then r.net else 0 end)::numeric(12,2)                  as "realized",
  (case when m.i = 0 then 0 else f.net end)::numeric(12,2)                  as "projected",
  (m.i > 0)                                                                 as "isFuture"
from months m
cross join base b
cross join realized r
cross join fixed f
order by m.i;
