# Edge Functions — Pluggy

Three functions plus the cron form the pipeline that fills `transactions`:

| Function         | Called by          | What it does                                              |
|------------------|--------------------|-----------------------------------------------------------|
| `pluggy-connect` | Frontend (user)    | Connect token for the widget + registers the bank accounts |
| `pluggy-sync`    | pg_cron (2x/day)   | Pulls every account's statement → upsert into transactions |
| `pluggy-sync-me` | Frontend (user)    | Same, on demand, only for the signed-in user ("Sync now")  |

## Secrets (once)

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are already injected by Supabase.
Only the Pluggy ones are missing (get them at https://dashboard.pluggy.ai):

```bash
supabase secrets set PLUGGY_CLIENT_ID=xxxx PLUGGY_CLIENT_SECRET=yyyy
```

## Deploy

```bash
# sync is triggered by the cron with the service key in the header → no verify_jwt
supabase functions deploy pluggy-sync --no-verify-jwt

# connect and sync-me are called by the frontend with the user's JWT → keep verify_jwt
supabase functions deploy pluggy-connect
supabase functions deploy pluggy-sync-me
```

## Scheduling

Run `migrations/0003_cron.sql`. First, store the URL and the service key in the
Vault (the file itself has the `vault.create_secret` command commented at the top).

## Full flow

1. The frontend opens the widget with the token from `GET pluggy-connect`.
2. The user connects their bank in the widget → gets an `itemId`.
3. The frontend does `POST pluggy-connect { itemId }` → accounts saved.
4. `pluggy-sync` runs twice a day (or manually) → transactions show up in the app.

## Run the sync by hand (testing)

```bash
curl -X POST 'https://<PROJECT_REF>.supabase.co/functions/v1/pluggy-sync' \
  -H "Authorization: Bearer <SERVICE_ROLE_KEY>"
```

## Sandbox

In the Pluggy Sandbox you can create a fake item (test bank) and validate the
whole pipeline without a real bank account.
