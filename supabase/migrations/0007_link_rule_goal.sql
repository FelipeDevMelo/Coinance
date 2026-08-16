-- ============================================================
-- 0007_link_rule_goal.sql
-- Vincula uma fixa a uma meta: marcar a fixa como paga no mês APORTA
-- automaticamente o valor dela na meta (e desmarcar retira).
-- Feito por gatilho no banco = atômico e idempotente (o unique de
-- recurring_payments impede aporte em dobro no mesmo mês).
-- ============================================================

alter table recurring_rules
  add column if not exists goal_id uuid references goals(id) on delete set null;

-- INSERT em recurring_payments  -> soma na meta vinculada
-- DELETE em recurring_payments  -> subtrai da meta
-- Roda no contexto do usuário (RLS das goals permite mexer só nas dele).
create or replace function apply_recurring_payment_to_goal()
returns trigger
language plpgsql
as $$
declare
  v_goal   uuid;
  v_amount numeric;
begin
  if (TG_OP = 'INSERT') then
    select goal_id, amount into v_goal, v_amount
      from recurring_rules where id = NEW.rule_id;
    if v_goal is not null then
      update goals
         set current_amount = current_amount + coalesce(v_amount, 0)
       where id = v_goal and user_id = NEW.user_id;
    end if;
    return NEW;

  elsif (TG_OP = 'DELETE') then
    -- Se a fixa foi apagada (cascade), a linha some daqui e v_goal fica null:
    -- aportes passados ficam na meta. Só o "desmarcar pago" direto subtrai.
    select goal_id, amount into v_goal, v_amount
      from recurring_rules where id = OLD.rule_id;
    if v_goal is not null then
      update goals
         set current_amount = greatest(current_amount - coalesce(v_amount, 0), 0)
       where id = v_goal and user_id = OLD.user_id;
    end if;
    return OLD;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_payment_goal_ins on recurring_payments;
create trigger trg_payment_goal_ins
  after insert on recurring_payments
  for each row execute function apply_recurring_payment_to_goal();

drop trigger if exists trg_payment_goal_del on recurring_payments;
create trigger trg_payment_goal_del
  after delete on recurring_payments
  for each row execute function apply_recurring_payment_to_goal();
