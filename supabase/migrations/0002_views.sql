-- ============================================================
-- 0002_views.sql  —  Aggregated views consumed by the screens
-- security_invoker = on  →  the view runs with the caller's
-- permissions, so table RLS still applies.
-- Columns are camelCase (quoted) to match CategorySlice and
-- MonthPoint in lib/types.ts 1:1.
-- ============================================================

-- ---------- v_spending_by_category ----------
-- Sum of EXPENSES for the current month, per category. Feeds the
-- "where my money goes" donut. Same logic as spendingByCategory().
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
  and date_trunc('month', t.date) = date_trunc('month', now())
group by c.id, c.name, c.series_var
having coalesce(sum(t.amount), 0) > 0
order by "total" desc;

-- ---------- v_recurring_projection ----------
-- Cash flow: current month (realized from transactions) + 6 months
-- ahead projected from active recurring rules only. The projection is
-- virtual — no future transaction is stored. Same logic as cashflowProjection().
create or replace view v_recurring_projection
with (security_invoker = on) as
with base as (
  select date_trunc('month', now())::date as base_month
),
realized as (  -- net amount already realized this month
  select coalesce(sum(case when t.type = 'income' then t.amount else -t.amount end), 0) as net
  from transactions t, base b
  where date_trunc('month', t.date) = b.base_month
),
fixed as (     -- monthly net of active recurring rules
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
