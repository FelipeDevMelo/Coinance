# Coinance

Self-hosted personal finance app: it pulls your statement from your banks via
Open Finance ([Pluggy](https://pluggy.ai)), categorizes it, forecasts your
recurring bills and shows where your money is going. Your data lives **in your
own** Supabase project — there is no central server. The owner can optionally let
other people sign up and use it with manual entry.

![license](https://img.shields.io/badge/license-MIT-green)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Edge%20Functions-3ECF8E)

## Screenshots

![Dashboard](docs/screenshots/dashboard.png)

| Forecast | Transactions |
|---|---|
| ![Forecast](docs/screenshots/forecast.png) | ![Transactions](docs/screenshots/transactions.png) |

| Goals | Sign in |
|---|---|
| ![Goals](docs/screenshots/goals.png) | ![Sign in](docs/screenshots/login.png) |

**Mobile (Brazilian Portuguese)**

<p>
  <img src="docs/screenshots/mobile-dashboard-pt.png" width="240" alt="Mobile dashboard">
  <img src="docs/screenshots/mobile-transactions-pt.png" width="240" alt="Mobile transactions">
  <img src="docs/screenshots/mobile-forecast-pt.png" width="240" alt="Mobile forecast">
</p>

All data in the screenshots is fictional.

## Features

- **Dashboard** — monthly KPIs, spending by category, month-over-month trend, alerts
- **Transactions** — add them by hand, or sync the owner's bank statement (twice a day or on demand)
- **Forecast** — future cash flow built from recurring rules and installment plans
- **Recurring bills & installments** — mark as paid, card installment plans
- **Budgets** per category, **savings goals** (e.g. emergency fund) and alerts
- **Editable categories** + **automatic categorization rules**
- **Transfers** between your own accounts, kept out of the totals
- **English and Brazilian Portuguese**
- **Responsive PWA** (sidebar on desktop, bottom navigation on mobile), light/dark theme

## Architecture

```
Browser (Next.js 14, App Router)
   │  anon key + RLS per user_id
   ▼
Supabase ── Postgres (tables, views, RLS)
   │        └─ pg_cron + Vault ──► triggers the sync twice a day
   ▼
Edge Functions (Deno) ── pluggy-connect · pluggy-sync · pluggy-sync-me
   │  PLUGGY_CLIENT_ID/SECRET + service_role (only here, never in the frontend)
   ▼
Pluggy (Open Finance) ──► your banks
```

| Folder | What's in it |
|---|---|
| `app/`, `components/` | Screens and UI (Tailwind + Recharts) |
| `lib/` | Data access, forecast rules, theme |
| `supabase/migrations/` | Schema, views, cron, RLS |
| `supabase/functions/` | Pluggy synchronization |

## Getting started

Prerequisites: Node 18+, a [Supabase](https://supabase.com) account (the Free
plan is enough) and a [Meu Pluggy](https://meu.pluggy.ai) account (free, personal use).

```bash
git clone https://github.com/FelipeDevMelo/Coinance.git && cd Coinance
npm install
cp .env.example .env.local   # fill in your Supabase URL and anon key
npm run dev                  # http://localhost:3000
```

The complete walkthrough (schema, login, seed, Edge Functions, cron and Vercel
deploy) is in **[DEPLOY.md](DEPLOY.md)**.

> Without the Supabase variables the app has no data to show — there is no demo
> mode yet (see the [ROADMAP](ROADMAP.md)).
>
> Pluggy covers **Brazilian** banks, so amounts are in BRL. The UI is available in
> English and Brazilian Portuguese.

## Security & privacy

This is a finance app — read [SECURITY.md](SECURITY.md). In short: everyone
hosts their own instance; every table has RLS; the `service_role` key and the
Pluggy secrets stay in the Edge Functions only.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [ROADMAP.md](ROADMAP.md).

## License

[MIT](LICENSE)
