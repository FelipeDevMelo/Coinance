# Schema do Supabase

## Ordem de execução (SQL Editor do Supabase Cloud)

1. `migrations/0001_schema.sql` — tabelas + RLS
2. `migrations/0002_views.sql` — views `v_gastos_por_categoria` e `v_projecao_fixas`
3. **Fazer o 1º login no app** (Supabase Auth cria o usuário)
4. `seed.sql` — categorias + fixas do seu CSV

## Estrutura

| Tabela            | Papel                                                        |
|-------------------|-------------------------------------------------------------|
| `accounts`        | Contas conectadas via Pluggy (Nubank, Inter, BB…)           |
| `categories`      | Categorias + cor da paleta; `pluggy_category` p/ auto-mapear |
| `transactions`    | Extrato realizado; `pluggy_transaction_id` único → upsert    |
| `recurring_rules` | Fixas manuais → base da projeção                            |

## Views (já no formato do frontend)

As colunas usam camelCase (`categoryId`, `seriesVar`, `isFuture`) pra bater 1:1
com `CategorySlice` e `MonthPoint` em `lib/types.ts`. No frontend, é só:

```ts
const { data } = await supabase!.from("v_gastos_por_categoria").select("*");
// data já é CategorySlice[]
```

- **`v_gastos_por_categoria`** → despesas do mês corrente por categoria (donut)
- **`v_projecao_fixas`** → mês atual realizado + 6 meses de projeção das fixas

## Segurança

RLS está **ligado** em todas as tabelas: cada usuário só enxerga as próprias
linhas. Como a `anon key` fica exposta no browser, isso não é opcional — é o que
protege seus dados bancários. As views usam `security_invoker = on`, então o RLS
continua valendo através delas.

- **Frontend (anon key):** lê, autenticado via Supabase Auth.
- **Edge Function de sync (service_role):** escreve; ignora RLS por design.
