-- ============================================================
-- 0003_cron.sql  —  Pluggy sync schedule (twice a day)
-- pg_cron fires pg_net → calls the pluggy-sync Edge Function.
-- Secrets come from the Vault (they are not stored in this file).
-- ============================================================

-- Observability column: when each account last synced.
alter table accounts add column if not exists last_synced_at timestamptz;

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- ------------------------------------------------------------
-- PREREQUISITE (run ONCE in the SQL Editor, with your values):
--
--   select vault.create_secret(
--     'https://<PROJECT_REF>.supabase.co/functions/v1/pluggy-sync', 'sync_url');
--   select vault.create_secret('<SERVICE_ROLE_KEY>', 'service_role_key');
--
-- The <PROJECT_REF> and the service key are in Project Settings → API.
-- ------------------------------------------------------------

-- Runs at 09:00 and 21:00 UTC.
-- Twice a day also keeps a free-tier project active (avoids inactivity pause).
select cron.schedule(
  'pluggy-sync',
  '0 9,21 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'sync_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')
    ),
    body := '{}'::jsonb
  );
  $$
);

-- To remove later:  select cron.unschedule('pluggy-sync');
-- To see the history:  select * from cron.job_run_details order by start_time desc;
