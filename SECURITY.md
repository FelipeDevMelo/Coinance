# Security policy

This app handles **financial data**. Everyone runs their **own instance** (their
own Supabase project and their own Pluggy credentials) — there is no central
server holding user data.

## Good practices when self-hosting

- **Never** commit `.env.local` or any key. The Supabase `service_role` key and
  `PLUGGY_CLIENT_SECRET` live only in the Edge Functions (`supabase secrets set`)
  and in the Vault — never in the frontend.
- The frontend only uses the `anon` key; data protection comes from **Row Level
  Security** (every table has RLS by `user_id`). Do not turn RLS off.
- Keep Supabase Auth restricted to your own email (disable new sign-ups if the
  app is only for you).

## Reporting a vulnerability

Please don't open a public issue. Use **Security → Report a vulnerability**
(GitHub Private Vulnerability Reporting) on this repository. I aim to reply
within 7 days.

If you committed a key by mistake: **revoke/rotate it immediately** — deleting
the commit is not enough.
