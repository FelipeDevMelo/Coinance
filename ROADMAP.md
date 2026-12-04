# Roadmap

What exists today and what could come next. Contributions are welcome — see
[CONTRIBUTING.md](CONTRIBUTING.md).

> ⚠️ This is a roadmap of **features**, not investment advice. Suggestions are
> general financial hygiene (budget, save, track), not personalized advice.

## ✅ Shipped

- **English and Brazilian Portuguese** — switch language in the menu or on the sign-in screen
- **Manual transactions** — add, edit and delete without connecting a bank
- **Optional sign-ups** — other people can use your instance; bank sync stays owner-only; self-service account deletion
- **Categories** — create, rename, merge duplicates, delete; re-categorize right from the Transactions screen
- **Automatic categorization rules** — "description contains X → category Y", applied on sync and retroactively
- **Budget per category** — monthly cap with a progress bar
- **Left this month** — income − recurring bills − installments − what you've already spent
- **Savings goals** — with quick contributions; a recurring rule can feed a goal when marked as paid
- **Alerts** — bills due soon, categories over budget, obligations above your balance
- **Month-over-month trend** — income vs expenses for the last months
- **Transfers** — mark a transaction as an internal transfer so it doesn't double-count
- **"Sync now" button** — pull the statement on demand instead of waiting for the cron
- **Installment plans** — finite card purchases that feed the forecast
- **PWA + responsive layout** — sidebar on desktop, bottom tabs on mobile, light/dark theme

## 🔜 Next

- [ ] **Demo mode** · M — run the app with fictional data and no backend (for screenshots, a live demo and first-time contributors)
- [ ] **Consolidated balance** · S — Pluggy already returns each account's balance; show the real total today in one place
- [ ] **Credit card bill view** · M — separate card bills (purchases + installments) from money in the account
- [ ] **Recurrence detection** · L — look at the history and suggest "this looks like a monthly subscription — make it a recurring rule?"
- [ ] **Monthly report / export** · S — month-end closing as PDF/CSV
- [ ] **Email / push notifications** · M — weekly summary and due-date reminders (needs an external service)
- [ ] **Other currencies and locales** · M — the UI speaks English and Portuguese, but amounts are BRL because Pluggy covers Brazilian banks
- [ ] **Automated tests** · M — unit tests for `lib/finance.ts` and an end-to-end smoke test

_S = small, M = medium, L = large effort._
