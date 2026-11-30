-- ============================================================
-- 0007_link_rule_goal.sql
-- Links a recurring rule to a goal: marking the rule as paid for the month
-- automatically CONTRIBUTES its amount to the goal (unmarking withdraws it).
-- Done with a database trigger = atomic and idempotent (the unique constraint
-- on recurring_payments prevents a double contribution in the same month).
-- ============================================================

alter table recurring_rules
  add column if not exists goal_id uuid references goals(id) on delete set null;

-- INSERT into recurring_payments  -> adds to the linked goal
-- DELETE from recurring_payments  -> subtracts from the goal
-- Runs in the user's context (goals RLS only lets them touch their own).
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
    -- If the rule was deleted (cascade), the row is gone and v_goal is null:
    -- past contributions stay in the goal. Only a direct "unmark paid" subtracts.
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
