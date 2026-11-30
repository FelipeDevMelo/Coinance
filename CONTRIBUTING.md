# Contributing

Contributions are welcome — issues, ideas and PRs.

## Running locally

1. Follow [DEPLOY.md](DEPLOY.md) to create your Supabase project and keys.
2. `cp .env.example .env.local` and fill it in.
3. `npm install && npm run dev`

## Before opening a PR

- Run `npx tsc --noEmit`; `npm run build` must pass.
- Database changes go in as a **new migration** in `supabase/migrations/`
  (never edit one that was already applied). Every new table needs **RLS** by `user_id`.
- Never include real data (amounts, names, statements) in seeds, tests or screenshots.
- Keep PRs small and focused; explain the *why*.
- The UI, code and docs are in English.

## Ideas for contributions

See the [ROADMAP.md](ROADMAP.md).
