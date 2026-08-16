# Edge Functions — Pluggy

Duas funções + o cron formam o pipeline que enche `transactions`:

| Função          | Quem chama        | O que faz                                             |
|-----------------|-------------------|-------------------------------------------------------|
| `pluggy-connect`| Frontend (usuário)| Connect token p/ o widget + registra contas do banco  |
| `pluggy-sync`   | pg_cron (2x/dia)  | Puxa o extrato de cada conta → upsert em transactions  |

## Segredos (uma vez)

`SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` já são injetados pelo Supabase.
Só faltam os do Pluggy (pegue em https://dashboard.pluggy.ai):

```bash
supabase secrets set PLUGGY_CLIENT_ID=xxxx PLUGGY_CLIENT_SECRET=yyyy
```

## Deploy

```bash
# sync é disparada pelo cron com a service key no header → dispensa verify_jwt
supabase functions deploy pluggy-sync --no-verify-jwt

# connect é chamada pelo frontend com o JWT do usuário → mantém verify_jwt
supabase functions deploy pluggy-connect
```

## Agendamento

Rode `migrations/0003_cron.sql`. Antes, guarde a URL e a service key no Vault
(o próprio arquivo tem o comando `vault.create_secret` comentado no topo).

## Fluxo completo

1. Frontend abre o widget com o token de `GET pluggy-connect`.
2. Usuário conecta o banco no widget → recebe um `itemId`.
3. Frontend faz `POST pluggy-connect { itemId }` → contas gravadas.
4. `pluggy-sync` roda 2x/dia (ou manual) → transações aparecem no app.

## Rodar o sync na mão (teste)

```bash
curl -X POST 'https://<PROJECT_REF>.supabase.co/functions/v1/pluggy-sync' \
  -H "Authorization: Bearer <SERVICE_ROLE_KEY>"
```

## Sandbox

No Pluggy Sandbox dá pra criar um item fake (banco de teste) e validar o
pipeline inteiro sem conta bancária real.
