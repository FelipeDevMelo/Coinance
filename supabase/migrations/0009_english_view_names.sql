-- ============================================================
-- 0009_english_view_names.sql  —  Rename views to English
-- Only needed for databases created before the rename; on a fresh
-- install 0002/0008 already create the English names, so this is a no-op.
-- ============================================================
do $$ begin
  if exists (select 1 from pg_views where viewname = 'v_gastos_por_categoria') then
    alter view v_gastos_por_categoria rename to v_spending_by_category;
  end if;
  if exists (select 1 from pg_views where viewname = 'v_projecao_fixas') then
    alter view v_projecao_fixas rename to v_recurring_projection;
  end if;
end $$;
