-- ============================================================
-- 0011_starter_data_language.sql
-- New users who signed up in Portuguese get Portuguese starter
-- categories and wallet. Existing users are not touched.
-- ============================================================
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_pt boolean := coalesce(new.raw_user_meta_data->>'lang', '') = 'pt';
  v_names text[] := case when v_pt
    then array['Moradia','Alimentação','Transporte','Saúde','Educação','Lazer','Assinaturas','Renda','Outros']
    else array['Housing','Food','Transport','Health','Education','Leisure','Subscriptions','Income','Other']
  end;
begin
  insert into categories (user_id, name, series_var)
  select new.id, n.name, '--series-' || (((n.i - 1) % 8) + 1)
  from unnest(v_names) with ordinality as n(name, i)
  on conflict (user_id, name) do nothing;
  insert into accounts (user_id, name, institution)
  values (new.id, case when v_pt then 'Carteira' else 'Wallet' end, 'Manual');
  return new;
end;
$$;
