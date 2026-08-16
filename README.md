# Finanças — MVP (frontend)

Controle financeiro pessoal com gráfico de gastos por categoria e projeção
automática de despesas fixas. Frontend do MVP; roda 100% com dados mock —
nenhum backend necessário pra ver as telas.

## Stack

- **Next.js 14** (App Router, TypeScript)
- **Tailwind CSS** — flat design, light/dark
- **Recharts** — gráficos
- Paleta de cores validada (colorblind-safe)

## Rodar

```bash
npm install
npm run dev
# abre http://localhost:3000
```

## Telas

- `/` — Dashboard: KPIs + donut "onde estou gastando"
- `/projecao` — Fluxo de caixa projetado só com as fixas + tabela de regras
- `/transacoes` — Extrato (virá da Pluggy)

## Arquitetura de dados

```
lib/types.ts      → modelo (espelha o schema futuro do Supabase)
lib/mock.ts       → dados de exemplo (baseados no CSV real de Março)
lib/finance.ts    → agregação por categoria + projeção das fixas
lib/supabase.ts   → cliente pronto (ocioso enquanto usa mock)
```

## Próximos passos (fazer no Claude Code)

1. Criar o schema no Supabase (tabelas + views `v_gastos_por_categoria`,
   `v_projecao_fixas`).
2. Preencher `.env.local` (ver `.env.example`).
3. Trocar as leituras de `mock` nas páginas por queries em `lib/supabase.ts`.
   Como o front consome os tipos de `lib/types.ts`, a troca é cirúrgica.
4. Edge Function + pg_cron puxando da Pluggy (Meu Pluggy, grátis) → Supabase.

A lógica de projeção em `lib/finance.ts` (`cashflowProjection`) é a mesma que
a view `v_projecao_fixas` vai reproduzir no Postgres.
