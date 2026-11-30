-- ============================================================
-- seed.sql  —  Sample categories and recurring rules (fictional values; edit freely).
-- Run AFTER your first login in the app (a user must exist in
-- auth.users). It picks the oldest user automatically.
-- Idempotent: safe to run again without duplicating anything.
-- ============================================================
do $$
declare
  v_user uuid;
begin
  select id into v_user from auth.users order by created_at asc limit 1;
  if v_user is null then
    raise exception 'No user found in auth.users. Sign in to the app first.';
  end if;

  -- Categories (name + palette color). pluggy_category is filled in later,
  -- according to the real labels Open Finance returns.
  insert into categories (user_id, name, series_var) values
    (v_user, 'Housing',       '--series-1'),
    (v_user, 'Subscriptions', '--series-2'),
    (v_user, 'Education',     '--series-3'),
    (v_user, 'Leisure',       '--series-4'),
    (v_user, 'Tech',          '--series-5'),
    (v_user, 'Savings',       '--series-7'),
    (v_user, 'Card',          '--series-8')
  on conflict (user_id, name) do nothing;

  -- Monthly recurring rules (so you don't re-enter everything every month).
  insert into recurring_rules (user_id, category_id, description, amount, type, day_of_month)
  select v_user, c.id, x.description, x.amount, x.type::tx_type, x.day
  from (values
    ('Salary',         3000.00, 'income',  5, 'Savings'),
    ('Emergency fund',  500.00, 'expense', 5, 'Savings'),
    ('Internet',        100.00, 'expense', 10, 'Housing'),
    ('Electricity',     150.00, 'expense', 8, 'Housing'),
    ('Streaming',        30.00, 'expense', 15, 'Subscriptions')
  ) as x(description, amount, type, day, cat)
  join categories c on c.user_id = v_user and c.name = x.cat
  where not exists (
    select 1 from recurring_rules r
    where r.user_id = v_user and r.description = x.description
  );
end $$;
