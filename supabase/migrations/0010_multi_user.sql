-- ============================================================
-- 0010_multi_user.sql  —  Safe to open sign-ups
--  1. Only the server (service_role) may write Pluggy identifiers.
--  2. New users start with default categories and a manual "Wallet".
--  3. Users can delete their own account.
-- ============================================================

-- ---------- 1. Pluggy identifiers are server-only ----------
-- RLS alone would let any user create a row carrying someone else's Pluggy id.
create or replace function protect_pluggy_account_ids()
returns trigger language plpgsql as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    if new.pluggy_item_id is not null or new.pluggy_account_id is not null then
      raise exception 'Pluggy fields can only be written by the server';
    end if;
  elsif new.pluggy_item_id is distinct from old.pluggy_item_id
     or new.pluggy_account_id is distinct from old.pluggy_account_id then
    raise exception 'Pluggy fields can only be written by the server';
  end if;
  return new;
end;
$$;

create or replace function protect_pluggy_transaction_ids()
returns trigger language plpgsql as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    if new.pluggy_transaction_id is not null then
      raise exception 'Pluggy fields can only be written by the server';
    end if;
  elsif new.pluggy_transaction_id is distinct from old.pluggy_transaction_id then
    raise exception 'Pluggy fields can only be written by the server';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_pluggy on accounts;
create trigger trg_protect_pluggy before insert or update on accounts
  for each row execute function protect_pluggy_account_ids();

drop trigger if exists trg_protect_pluggy on transactions;
create trigger trg_protect_pluggy before insert or update on transactions
  for each row execute function protect_pluggy_transaction_ids();

-- ---------- 2. Starter data for new users ----------
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into categories (user_id, name, series_var) values
    (new.id, 'Housing',       '--series-1'),
    (new.id, 'Food',          '--series-2'),
    (new.id, 'Transport',     '--series-3'),
    (new.id, 'Health',        '--series-4'),
    (new.id, 'Education',     '--series-5'),
    (new.id, 'Leisure',       '--series-6'),
    (new.id, 'Subscriptions', '--series-7'),
    (new.id, 'Income',        '--series-8'),
    (new.id, 'Other',         '--series-1')
  on conflict (user_id, name) do nothing;
  insert into accounts (user_id, name, institution) values (new.id, 'Wallet', 'Manual');
  return new;
end;
$$;

drop trigger if exists trg_new_user on auth.users;
create trigger trg_new_user after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- 3. Self-service account deletion ----------
-- Every table references auth.users with ON DELETE CASCADE.
create or replace function delete_my_account()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function delete_my_account() from public, anon;
grant execute on function delete_my_account() to authenticated;
