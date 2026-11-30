-- ============================================================
-- seed.sql  —  Categorias e fixas iniciais de EXEMPLO (valores fictícios; edite à vontade).
-- Rode DEPOIS de fazer o 1º login no app (precisa existir um
-- usuário em auth.users). Pega o usuário mais antigo automaticamente.
-- Idempotente: pode rodar de novo sem duplicar.
-- ============================================================
do $$
declare
  v_user uuid;
begin
  select id into v_user from auth.users order by created_at asc limit 1;
  if v_user is null then
    raise exception 'Nenhum usuário em auth.users. Faça login no app primeiro.';
  end if;

  -- Categorias (name + cor da paleta). pluggy_category preenche depois,
  -- conforme os rótulos reais que o Open Finance devolver.
  insert into categories (user_id, name, series_var) values
    (v_user, 'Moradia',     '--series-1'),
    (v_user, 'Assinaturas', '--series-2'),
    (v_user, 'Educação',    '--series-3'),
    (v_user, 'Lazer',       '--series-4'),
    (v_user, 'Tecnologia',  '--series-5'),
    (v_user, 'Reserva',     '--series-7'),
    (v_user, 'Cartão',      '--series-8')
  on conflict (user_id, name) do nothing;

  -- Fixas mensais (o que resolve o "reeditar tudo todo mês").
  insert into recurring_rules (user_id, category_id, description, amount, type, day_of_month)
  select v_user, c.id, x.description, x.amount, x.type::tx_type, x.day
  from (values
    ('Salário',               3000.00, 'income',  5, 'Reserva'),
    ('Reserva de emergência',  500.00, 'expense', 5, 'Reserva'),
    ('Internet',                100.00, 'expense', 10, 'Moradia'),
    ('Energia',                 150.00, 'expense', 8, 'Moradia'),
    ('Streaming',                30.00, 'expense', 15, 'Assinaturas')
  ) as x(description, amount, type, day, cat)
  join categories c on c.user_id = v_user and c.name = x.cat
  where not exists (
    select 1 from recurring_rules r
    where r.user_id = v_user and r.description = x.description
  );
end $$;
