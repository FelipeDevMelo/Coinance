-- ============================================================
-- 0003_cron.sql  —  Agendamento do sync do Pluggy (2x/dia)
-- pg_cron dispara pg_net → chama a Edge Function pluggy-sync.
-- Segredos vêm do Vault (não ficam neste arquivo).
-- ============================================================

-- Coluna de observabilidade: quando cada conta sincronizou por último.
alter table accounts add column if not exists last_synced_at timestamptz;

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- ------------------------------------------------------------
-- PRÉ-REQUISITO (rode UMA VEZ no SQL Editor, com seus valores):
--
--   select vault.create_secret(
--     'https://<PROJECT_REF>.supabase.co/functions/v1/pluggy-sync', 'sync_url');
--   select vault.create_secret('<SERVICE_ROLE_KEY>', 'service_role_key');
--
-- O <PROJECT_REF> e a service key estão em Project Settings → API.
-- ------------------------------------------------------------

-- Roda 09:00 e 21:00 UTC (~06h e ~18h no horário de Brasília).
-- 2x/dia mantém o projeto free-tier ativo (evita a pausa por inatividade).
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

-- Para remover depois:  select cron.unschedule('pluggy-sync');
-- Para ver o histórico:  select * from cron.job_run_details order by start_time desc;
