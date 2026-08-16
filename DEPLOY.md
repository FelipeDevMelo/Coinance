# Colocar no ar — checklist

Ordem única, do zero até o extrato aparecendo no app. Faça **na sequência** —
alguns passos dependem do anterior (o seed precisa do 1º login; o cron precisa
das funções e do Vault).

> Legenda: 🖥️ terminal · 🌐 painel Supabase · 🏦 painel Pluggy · 📝 arquivo

---

## Fase 0 — Pré-requisitos (uma vez)

- [ ] 🖥️ Node 18+ e a **Supabase CLI** instalados (`supabase --version`)
- [ ] 🌐 Conta no Supabase criada
- [ ] 🏦 Conta no **Meu Pluggy** criada (https://meu.pluggy.ai) — grátis, sem
      expiração, pra uso pessoal
- [ ] 🏦 Conta no dashboard (https://dashboard.pluggy.ai) — abre com trial de 15
      dias dos recursos **comerciais**, mas o uso pessoal via conector "Meu
      Pluggy" **continua grátis** depois disso
- [ ] 🖥️ Repositório clonado e `npm install` rodado

---

## Fase 1 — Supabase: projeto e chaves

- [ ] 🌐 Criar um projeto novo (região mais perto, plano Free)
- [ ] 🌐 Em **Project Settings → API**, anotar:
  - `Project URL` → ex. `https://abcd1234.supabase.co`
  - `Project Ref` → o `abcd1234` da URL
  - `anon public` key
  - `service_role` key  ⚠️ **secreta — nunca vai pro frontend nem pro git**

---

## Fase 2 — Frontend: variáveis de ambiente

- [ ] 📝 Criar `.env.local` na raiz do projeto:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
NEXT_PUBLIC_PLUGGY_SANDBOX=true   # true enquanto testa; false em produção
```

---

## Fase 3 — Schema (SQL Editor do Supabase)

Rode **nesta ordem**, um de cada vez, colando o conteúdo do arquivo:

- [ ] 🌐 `supabase/migrations/0001_schema.sql`  (tabelas + RLS)
- [ ] 🌐 `supabase/migrations/0002_views.sql`  (views)
- [ ] 🌐 `supabase/migrations/0004_recurring_payments.sql`  (marcar fixa como paga)
- [ ] 🌐 `supabase/migrations/0005_installments.sql`  (parcelamentos do cartão)
- [ ] 🌐 `supabase/migrations/0006_budgets_goals_rules.sql`  (orçamento, metas, regras)
- [ ] 🌐 `supabase/migrations/0007_link_rule_goal.sql`  (fixa alimenta meta ao marcar pago)
- [ ] 🌐 `supabase/migrations/0008_transfers.sql`  (transferências + recria as 2 views)
- [ ] ⏸️ **`0003_cron.sql` fica pra Fase 8** — depende das funções e do Vault

---

## Fase 4 — Auth: liberar o redirect

- [ ] 🌐 **Authentication → URL Configuration**:
  - `Site URL` → `http://localhost:3000`
  - **Redirect URLs** → adicionar `http://localhost:3000`
  - (na produção, adicionar também a URL real do app)

Sem isso o link mágico volta com erro de redirect.

---

## Fase 5 — Primeiro login (cria seu usuário)

- [ ] 🖥️ `npm run dev`
- [ ] 🌐 Abrir `http://localhost:3000`, digitar seu e-mail, clicar no link mágico
      **na mesma máquina** → entra no app
- [ ] Isso cria a linha em `auth.users` que o seed precisa

---

## Fase 6 — Seed (categorias + fixas)

- [ ] 🌐 No SQL Editor, rodar `supabase/seed.sql`
- [ ] Conferir: a tela **Projeção** já deve mostrar o fluxo das fixas

---

## Fase 7 — Pluggy + deploy das Edge Functions

> **Meu Pluggy (grátis):** o fluxo tem 3 pontas —
> 1. conecte seus bancos em **meu.pluggy.ai**;
> 2. em **dashboard.pluggy.ai**, crie uma **aplicação** e copie Client ID/Secret;
> 3. na aplicação, selecione o conector **"Meu Pluggy"** e autorize sua conta do
>    meu.pluggy.ai. O trial de 15 dias é só dos recursos comerciais — o uso
>    pessoal via esse conector segue grátis.

- [ ] 🏦 Conectar os bancos em **meu.pluggy.ai**
- [ ] 🏦 Na aplicação em **dashboard.pluggy.ai**, copiar `CLIENT_ID` (é um **UUID
      com hífens** — não confunda com o Secret) e `CLIENT_SECRET`
- [ ] 🏦 Selecionar o conector **"Meu Pluggy"** na aplicação e autorizar sua conta
- [ ] 🖥️ Logar e linkar a CLI ao projeto:

```bash
supabase login
supabase link --project-ref <PROJECT_REF>
```

- [ ] 🖥️ Configurar os segredos do Pluggy nas funções:

```bash
supabase secrets set PLUGGY_CLIENT_ID=<client id> PLUGGY_CLIENT_SECRET=<client secret>
```

> `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` já são injetados automaticamente
> nas funções — **não** precisa setar.

- [ ] 🖥️ Deploy das duas funções:

```bash
supabase functions deploy pluggy-connect
```

```bash
supabase functions deploy pluggy-sync --no-verify-jwt
```

```bash
supabase functions deploy pluggy-sync-me
```

(`pluggy-connect` mantém verify_jwt — é chamada com o JWT do usuário.
`pluggy-sync` usa `--no-verify-jwt` porque é o cron que autentica, via header
com a service key.)

---

## Fase 8 — Agendamento (Vault + cron)

- [ ] 🌐 No SQL Editor, guardar os segredos do cron no Vault (troque os valores):

```sql
select vault.create_secret(
  'https://<PROJECT_REF>.supabase.co/functions/v1/pluggy-sync', 'sync_url');
select vault.create_secret('<SERVICE_ROLE_KEY>', 'service_role_key');
```

- [ ] 🌐 Agora sim rodar `supabase/migrations/0003_cron.sql` (agenda o sync 2x/dia)
- [ ] 🌐 Conferir o agendamento: `select * from cron.job;`

---

## Fase 9 — Testar no Sandbox

- [ ] 🌐 No app, tela **Transações** → **"+ Conectar conta"**
- [ ] 🏦 No widget, escolher o conector **"Meu Pluggy"** (espelha o que você já
      conectou em meu.pluggy.ai) e autorizar.
      • Se preferir testar antes com dados fake, ligue `NEXT_PUBLIC_PLUGGY_SANDBOX=true`
        e escolha um banco **Sandbox**.
      • Se o conector "Meu Pluggy" não aparecer no widget: crie o item uma vez no
        dashboard e chame o `POST pluggy-connect { itemId }` com o itemId.
- [ ] Deve aparecer "X conta(s) conectada(s)…"
- [ ] 🖥️ Rodar o sync na mão (sem esperar o cron):

```bash
curl -X POST 'https://<PROJECT_REF>.supabase.co/functions/v1/pluggy-sync' -H "Authorization: Bearer <SERVICE_ROLE_KEY>"
```

- [ ] Resposta esperada: `{"ok":true,"accounts":N,"upserted":M}`
- [ ] 🌐 Recarregar **Transações** e **Dashboard** → o extrato do sandbox aparece

### Se der errado, olhe primeiro

- [ ] 🌐 Logs da função: **Edge Functions → pluggy-sync → Logs**
- [ ] 🌐 Histórico do cron: `select * from cron.job_run_details order by start_time desc limit 5;`
- [ ] 🌐 Dados crus: `select count(*) from transactions;`

**Pontos que só o teste real confirma** (valide aqui):
- sinal do valor (receita vs despesa) batendo com o esperado
- categorias sendo criadas a partir dos rótulos do Pluggy
- a data das transações

---

## Fase 10 — Ir pra produção

- [ ] 🏦 No **Meu Pluggy**, conectar seus bancos reais (Nubank/Inter/BB) — as
      mesmas credenciais Client ID/Secret do uso pessoal já servem, não precisa
      de plano pago
- [ ] 📝 No ambiente de produção, `NEXT_PUBLIC_PLUGGY_SANDBOX=false`
- [ ] 🌐 Adicionar a URL de produção nos **Redirect URLs** do Auth
- [ ] 🖥️ Publicar o Next (ex.: Vercel) com as 3 env vars de produção
- [ ] 🌐 Conectar seu banco real (Nubank/Inter/BB) e rodar o sync manual uma vez
- [ ] Deixar o cron cuidar do resto (2x/dia)

---

## Resumo das dependências (por que a ordem importa)

```
0001/0002 schema ─► 1º login ─► seed
                      │
Pluggy secrets ─► deploy funções ─► Vault ─► 0003 cron
                      │
                 conectar conta ─► sync ─► transações no app
```
