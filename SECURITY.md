# Security policy

This app handles **financial data**. There is no central Coinance server: each
instance has its own Supabase project and Pluggy credentials. An instance owner
may open sign-ups; those users' data lives in the owner's database, and bank
sync stays restricted to the owner (`PLUGGY_OWNER_USER_ID`).

## Good practices when self-hosting

- **Never** commit `.env.local` or any key. The Supabase `service_role` key and
  `PLUGGY_CLIENT_SECRET` live only in the Edge Functions (`supabase secrets set`)
  and in the Vault — never in the frontend.
- The frontend only uses the `anon` key; data protection comes from **Row Level
  Security** (every table has RLS by `user_id`). Do not turn RLS off.
- Disable new sign-ups if the app is only for you. Before opening them, follow
  the checklist in [DEPLOY.md](DEPLOY.md).

## Reporting a vulnerability

Please don't open a public issue. Use **Security → Report a vulnerability**
(GitHub Private Vulnerability Reporting) on this repository. I aim to reply
within 7 days.

If you committed a key by mistake: **revoke/rotate it immediately** — deleting
the commit is not enough.
