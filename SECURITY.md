# Política de segurança

Este app lida com **dados financeiros**. Cada pessoa roda a **própria instância**
(próprio projeto Supabase e próprias credenciais Pluggy) — não existe servidor
central com dados de usuários.

## Boas práticas ao hospedar

- **Nunca** commite `.env.local` nem chaves. A `service_role` do Supabase e o
  `PLUGGY_CLIENT_SECRET` ficam só nas Edge Functions (`supabase secrets set`) e
  no Vault — jamais no frontend.
- O frontend usa apenas a chave `anon`; a proteção dos dados vem do **Row Level
  Security** (todas as tabelas têm RLS por `user_id`). Não desligue o RLS.
- Mantenha o Supabase Auth restrito ao seu e-mail (desative novos cadastros se o
  app for só seu).

## Reportando uma vulnerabilidade

Não abra issue pública. Use **Security → Report a vulnerability** (GitHub
Private Vulnerability Reporting) neste repositório. Respondo em até 7 dias.

Se você commitou uma chave por engano: **revogue/rotacione imediatamente** —
apagar o commit não basta.
