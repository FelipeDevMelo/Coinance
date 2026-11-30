# Contribuindo

Contribuições são bem-vindas — issues, ideias e PRs.

## Rodando localmente

1. Siga o [DEPLOY.md](DEPLOY.md) para criar seu projeto Supabase e as chaves.
2. `cp .env.example .env.local` e preencha.
3. `npm install && npm run dev`

## Antes de abrir um PR

- Rode `npx tsc --noEmit`; `npm run build` precisa passar.
- Mudanças no banco entram como **nova migration** em `supabase/migrations/`
  (nunca edite uma já aplicada). Toda tabela nova precisa de **RLS** por `user_id`.
- Nunca inclua dados reais (valores, nomes, extratos) em seed, testes ou screenshots.
- PRs pequenos e focados; descreva o *porquê*.

## Ideias de contribuição

Veja o [ROADMAP.md](ROADMAP.md).
