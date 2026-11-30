# Supabase schema

## Run order (Supabase Cloud SQL Editor)

See [DEPLOY.md](../DEPLOY.md) for the full walkthrough. In short:

1. `migrations/0001_schema.sql` — tables + RLS
2. `migrations/0002_views.sql` — views `v_spending_by_category` and `v_recurring_projection`
3. `migrations/0004` … `0009` — payments, installments, budgets/goals/rules, transfers
4. **Sign in to the app once** (Supabase Auth creates the user)
5. `seed.sql` — sample categories + recurring rules (fictional values)
6. `migrations/0003_cron.sql` — last, after the Edge Functions and the Vault are set up

## Structure

| Table                  | Role                                                          |
|------------------------|---------------------------------------------------------------|
| `accounts`             | Accounts connected through Pluggy (Nubank, Inter, BB…)         |
| `categories`           | Categories + palette color; `pluggy_category` for auto-mapping |
| `transactions`         | Realized statement; unique `pluggy_transaction_id` → upsert    |
| `recurring_rules`      | Manual recurring bills → basis of the forecast                 |
| `recurring_payments`   | "Paid this month" state per recurring rule                     |
| `installments`         | Card installment plans (+ `installment_payments`)              |
| `budgets` / `goals`    | Monthly cap per category / savings goals                       |
| `category_rules`       | "Description contains X → category Y"                          |

## Views (already in the frontend's shape)

Columns use camelCase (`categoryId`, `seriesVar`, `isFuture`) to match
`CategorySlice` and `MonthPoint` in `lib/types.ts` 1:1. In the frontend:

```ts
const { data } = await supabase!.from("v_spending_by_category").select("*");
// data is already CategorySlice[]
```

- **`v_spending_by_category`** → current-month expenses per category (donut)
- **`v_recurring_projection`** → current month realized + 6 months of forecast from recurring rules

## Security

RLS is **on** for every table: each user only sees their own rows. Since the
`anon key` is exposed in the browser, this is not optional — it is what protects
your banking data. The views use `security_invoker = on`, so RLS still applies
through them.

- **Frontend (anon key):** reads, authenticated via Supabase Auth.
- **Sync Edge Functions (service_role):** write; they bypass RLS by design.
