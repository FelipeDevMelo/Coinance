# Going live — checklist

One fixed order, from zero to your statement showing up in the app. Follow it
**in sequence** — some steps depend on the previous one (the seed needs the
first login; the cron needs the functions and the Vault).

> Legend: 🖥️ terminal · 🌐 Supabase dashboard · 🏦 Pluggy dashboard · 📝 file

---

## Phase 0 — Prerequisites (once)

- [ ] 🖥️ Node 18+ and the **Supabase CLI** installed (`supabase --version`)
- [ ] 🌐 A Supabase account
- [ ] 🏦 A **Meu Pluggy** account (https://meu.pluggy.ai) — free, no expiry,
      for personal use
- [ ] 🏦 A dashboard account (https://dashboard.pluggy.ai) — it opens with a
      15-day trial of the **commercial** features, but personal use through the
      "Meu Pluggy" connector **stays free** afterwards
- [ ] 🖥️ Repository cloned and `npm install` done

> **Note:** Pluggy is an Open Finance provider for **Brazilian** banks. Amounts
> are shown in BRL.

---

## Phase 1 — Supabase: project and keys

- [ ] 🌐 Create a new project (closest region, Free plan)
- [ ] 🌐 In **Project Settings → API**, note down:
  - `Project URL` → e.g. `https://abcd1234.supabase.co`
  - `Project Ref` → the `abcd1234` part of the URL
  - `anon public` key
  - `service_role` key  ⚠️ **secret — never goes to the frontend or to git**

---

## Phase 2 — Frontend: environment variables

- [ ] 📝 Create `.env.local` in the project root (see `.env.example`):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
NEXT_PUBLIC_PLUGGY_SANDBOX=true   # true while testing; false in production
```

---

## Phase 3 — Schema (Supabase SQL Editor)

Run **in this order**, one at a time, pasting each file's contents:

- [ ] 🌐 `supabase/migrations/0001_schema.sql`  (tables + RLS)
- [ ] 🌐 `supabase/migrations/0002_views.sql`  (views)
- [ ] 🌐 `supabase/migrations/0004_recurring_payments.sql`  (mark a recurring rule as paid)
- [ ] 🌐 `supabase/migrations/0005_installments.sql`  (card installment plans)
- [ ] 🌐 `supabase/migrations/0006_budgets_goals_rules.sql`  (budgets, goals, rules)
- [ ] 🌐 `supabase/migrations/0007_link_rule_goal.sql`  (a rule feeds a goal when marked as paid)
- [ ] 🌐 `supabase/migrations/0008_transfers.sql`  (transfers + recreates the 2 views)
- [ ] 🌐 `supabase/migrations/0009_english_view_names.sql`  (only renames views on older databases; no-op otherwise)
- [ ] 🌐 `supabase/migrations/0010_multi_user.sql`  (server-only bank ids, starter categories, account deletion)
- [ ] 🌐 `supabase/migrations/0011_starter_data_language.sql`  (starter categories in the sign-up language)
- [ ] ⏸️ **`0003_cron.sql` waits for Phase 8** — it depends on the functions and the Vault

---

## Phase 4 — Auth: allow the redirect

- [ ] 🌐 **Authentication → URL Configuration**:
  - `Site URL` → `http://localhost:3000`
  - **Redirect URLs** → add `http://localhost:3000`
  - (in production, also add the real app URL)
- [ ] 🌐 Create your user in **Authentication → Users** (email + password) and,
      if the app is only for you, disable new sign-ups

Without this, the password-reset link comes back with a redirect error.

---

## Phase 5 — First login (creates your user)

- [ ] 🖥️ `npm run dev`
- [ ] 🌐 Open `http://localhost:3000` and sign in with the user you created
- [ ] This guarantees the row in `auth.users` that the seed needs

---

## Phase 6 — Seed (categories + recurring rules)

- [ ] 🌐 In the SQL Editor, run `supabase/seed.sql` (fictional sample values —
      edit them first, or just edit/delete them in the app afterwards)
- [ ] Check: the **Forecast** screen should already show the recurring-rules cash flow

---

## Phase 7 — Pluggy + Edge Functions deploy

> **Meu Pluggy (free):** the flow has 3 parts —
> 1. connect your banks at **meu.pluggy.ai**;
> 2. at **dashboard.pluggy.ai**, create an **application** and copy the Client ID/Secret;
> 3. in the application, select the **"Meu Pluggy"** connector and authorize your
>    meu.pluggy.ai account. The 15-day trial only covers the commercial
>    features — personal use through that connector stays free.

- [ ] 🏦 Connect your banks at **meu.pluggy.ai**
- [ ] 🏦 In the application at **dashboard.pluggy.ai**, copy `CLIENT_ID` (a
      **UUID with hyphens** — don't confuse it with the Secret) and `CLIENT_SECRET`
- [ ] 🏦 Select the **"Meu Pluggy"** connector in the application and authorize your account
- [ ] 🖥️ Log in and link the CLI to the project:

```bash
supabase login
supabase link --project-ref <PROJECT_REF>
```

- [ ] 🖥️ Set the Pluggy secrets for the functions:

```bash
supabase secrets set PLUGGY_CLIENT_ID=<client id> PLUGGY_CLIENT_SECRET=<client secret>
```

> `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected into the
> functions automatically — you do **not** need to set them.

- [ ] 🖥️ **Name the bank-sync owner.** Copy your user's UID from
      **Authentication → Users** and set it. Without it nobody can sync:

```bash
supabase secrets set PLUGGY_OWNER_USER_ID=<your user uid>
```

- [ ] 📝 Put the same UID in `NEXT_PUBLIC_PLUGGY_OWNER_ID` (`.env.local` and
      Vercel), otherwise the bank buttons stay hidden

- [ ] 🖥️ Deploy the functions:

```bash
supabase functions deploy pluggy-connect
```

```bash
supabase functions deploy pluggy-sync --no-verify-jwt
```

```bash
supabase functions deploy pluggy-sync-me
```

(`pluggy-connect` keeps verify_jwt — it is called with the user's JWT.
`pluggy-sync` uses `--no-verify-jwt` because the cron authenticates it with the
service key in a header.)

---

## Phase 8 — Scheduling (Vault + cron)

- [ ] 🌐 In the SQL Editor, store the cron secrets in the Vault (replace the values):

> ⚠️ Replace each placeholder **including the `<` and `>`**: the URL looks like
> `https://abcd1234.supabase.co/...`, not `https://<abcd1234>.supabase.co/...`.
> The key is the **secret** one (`service_role`, or an `sb_secret_...` key),
> never the `anon` / `sb_publishable_...` one. Don't keep the query saved
> afterwards, since it contains the key.

```sql
select vault.create_secret(
  'https://<PROJECT_REF>.supabase.co/functions/v1/pluggy-sync', 'sync_url');
select vault.create_secret('<SERVICE_ROLE_KEY>', 'service_role_key');
```

- [ ] 🌐 Now run `supabase/migrations/0003_cron.sql` (schedules the sync twice a day)
- [ ] 🌐 Check the schedule: `select * from cron.job;`
- [ ] 🌐 **Test the call now.** A scheduled job can fail silently for months. Run
      the command below, wait about a minute, then run the second one; expect
      `status_code` 200:

```sql
select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name = 'sync_url'),
  headers := jsonb_build_object('Authorization', 'Bearer ' ||
    (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')),
  timeout_milliseconds := 90000);
```

```sql
select status_code, content, error_msg from net._http_response order by created desc limit 1;
```

> To fix a wrong value, don't create it again; update it:
> `select vault.update_secret(id, 'new value') from vault.secrets where name = 'sync_url';`

---

## Phase 9 — Test in the Sandbox

- [ ] 🌐 In the app, **Transactions** screen → **"+ Connect account"**
- [ ] 🏦 In the widget, pick the **"Meu Pluggy"** connector (it mirrors what you
      already connected at meu.pluggy.ai) and authorize.
      • To test with fake data first, turn on `NEXT_PUBLIC_PLUGGY_SANDBOX=true`
        and pick a **Sandbox** bank.
      • If the "Meu Pluggy" connector doesn't show up in the widget: create the
        item once in the dashboard and call `POST pluggy-connect { itemId }`
        with that itemId.
- [ ] You should see "X account(s) connected…"
- [ ] 🖥️ Run the sync by hand (without waiting for the cron):

```bash
curl -X POST 'https://<PROJECT_REF>.supabase.co/functions/v1/pluggy-sync' -H "Authorization: Bearer <SERVICE_ROLE_KEY>"
```

- [ ] Expected response: `{"ok":true,"accounts":N,"upserted":M}`
- [ ] 🌐 Reload **Transactions** and **Dashboard** → the sandbox statement shows up

### If something goes wrong, look here first

- [ ] 🌐 Function logs: **Edge Functions → pluggy-sync → Logs**
- [ ] 🌐 Cron history: `select * from cron.job_run_details order by start_time desc limit 5;`
- [ ] 🌐 Raw data: `select count(*) from transactions;`

**Points only a real test confirms** (validate here):
- the amount sign (income vs expense) matching what you expect
- categories being created from Pluggy's labels
- transaction dates

---

## Phase 10 — Going to production

- [ ] 🏦 In **Meu Pluggy**, connect your real banks — the same Client ID/Secret
      from personal use work, no paid plan needed
- [ ] 📝 In the production environment, `NEXT_PUBLIC_PLUGGY_SANDBOX=false`
- [ ] 🌐 Add the production URL to the Auth **Redirect URLs**
- [ ] 🖥️ Deploy Next (e.g. Vercel) with the 3 production env vars. `vercel.json`
      already schedules `/api/keepalive` daily so the Supabase free tier doesn't pause
- [ ] 🌐 Connect your real bank and run the sync manually once
- [ ] Let the cron handle the rest (twice a day)

---

## Optional — let other people sign up

Others get manual entry only; bank sync stays with the owner. Do these **in order**:

- [ ] Run `0010_multi_user.sql`, set `PLUGGY_OWNER_USER_ID` and redeploy the
      **three** functions
- [ ] 🌐 Confirm every account with a bank id is yours:
      `select distinct user_id from accounts where pluggy_account_id is not null;`
- [ ] 🌐 **Authentication → Emails → SMTP Settings**: configure your own SMTP
      (the built-in sender is heavily rate-limited) and keep "Confirm email" on
- [ ] 📝 In Vercel set `NEXT_PUBLIC_ALLOW_SIGNUP=true` and
      `NEXT_PUBLIC_PRIVACY_CONTACT=<contact>`, then redeploy
- [ ] 🌐 Enable new sign-ups in **Authentication → Sign In / Providers**
- [ ] Review the text in `app/privacy/page.tsx`
- [ ] Create a second account and confirm it sees none of your data

---

## Dependency summary (why the order matters)

```
0001/0002 schema ─► 1st login ─► seed
                      │
Pluggy secrets ─► deploy functions ─► Vault ─► 0003 cron
                      │
                 connect account ─► sync ─► transactions in the app
```
