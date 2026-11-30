# Finanças

Controle financeiro pessoal **self-hosted**: puxa seu extrato dos bancos via
Open Finance ([Pluggy](https://pluggy.ai)), categoriza, projeta suas contas fixas
e mostra pra onde o dinheiro está indo. Seus dados ficam **no seu** projeto
Supabase — não existe servidor central.

![license](https://img.shields.io/badge/license-MIT-green)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Edge%20Functions-3ECF8E)

<!-- TODO: adicionar screenshots/GIF (desktop e mobile) em docs/ -->

## Funcionalidades

- **Dashboard** — KPIs do mês, gastos por categoria, fluxo de caixa e tendência mês a mês
- **Transações** — extrato sincronizado automaticamente (2x/dia) ou sob demanda
- **Projeção** — fluxo de caixa futuro a partir das contas fixas e parcelamentos
- **Fixas e parcelas** — marcar como pago, parcelamentos de cartão
- **Orçamento** por categoria, **metas** (ex.: reserva de emergência) e alertas
- **Categorias** editáveis + **regras de categorização automática**
- **Transferências** entre contas fora dos gastos
- **PWA** responsivo (sidebar no desktop, navegação inferior no mobile), tema claro/escuro

## Arquitetura

```
Navegador (Next.js 14, App Router)
   │  chave anon + RLS por user_id
   ▼
Supabase ── Postgres (tabelas, views, RLS)
   │        └─ pg_cron + Vault ──► dispara o sync 2x/dia
   ▼
Edge Functions (Deno) ── pluggy-connect · pluggy-sync · pluggy-sync-me
   │  PLUGGY_CLIENT_ID/SECRET + service_role (só aqui, nunca no front)
   ▼
Pluggy (Open Finance) ──► seus bancos
```

| Pasta | O que tem |
|---|---|
| `app/`, `components/` | Telas e UI (Tailwind + Recharts) |
| `lib/` | Acesso a dados, regras de projeção, tema |
| `supabase/migrations/` | Schema, views, cron, RLS |
| `supabase/functions/` | Sincronização com a Pluggy |

## Rodando

Pré-requisitos: Node 18+, conta no [Supabase](https://supabase.com) (plano Free
serve) e conta no [Meu Pluggy](https://meu.pluggy.ai) (grátis, uso pessoal).

```bash
git clone <este-repo> && cd <este-repo>
npm install
cp .env.example .env.local   # preencha URL e anon key do Supabase
npm run dev                  # http://localhost:3000
```

O passo a passo completo (schema, login, seed, Edge Functions, cron e deploy na
Vercel) está no **[DEPLOY.md](DEPLOY.md)**.

> Sem as variáveis do Supabase o app não carrega dados — não há modo demo ainda
> (veja o [ROADMAP](ROADMAP.md)).

## Segurança e privacidade

App financeiro: leia o [SECURITY.md](SECURITY.md). Resumo: cada pessoa hospeda a
própria instância; todas as tabelas têm RLS; `service_role` e segredos da Pluggy
ficam só nas Edge Functions.

## Contribuindo

Veja o [CONTRIBUTING.md](CONTRIBUTING.md) e o [ROADMAP.md](ROADMAP.md).

## Licença

[MIT](LICENSE)
