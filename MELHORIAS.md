# Roadmap de melhorias — o que pode melhorar suas finanças

Priorizado por **impacto no bolso ÷ esforço**. Cada item diz *o que é*, *por que
ajuda de verdade*, o esforço (P=pequeno, M=médio, G=grande) e onde encaixa no
app que já existe.

> ⚠️ Isto é um roadmap de **funcionalidades**, não recomendação de investimento.
> As sugestões são higiene financeira geral (orçar, reservar, acompanhar), não
> conselho personalizado sobre onde alocar dinheiro.

---

## 📌 Status (2026-07-26)

**✅ Implementado:** Categorias (criar/renomear/mesclar/remover + recategorizar) ·
Regras de categorização automática (no sync + retroativo) · Orçamento por
categoria · Sobra do mês · Meta de reserva · Alertas · Tendência mês a mês ·
Botão "sincronizar agora".

**⏳ Pendente (precisa de mais dados do Pluggy):** Saldo consolidado · Fatura do
cartão · Detectar recorrências.

**🔒 Depende de você (serviço externo + chaves):** E-mail · Notificação push.

> Precisa aplicar no Supabase: migration `0006_budgets_goals_rules.sql` e
> deploy da função `pluggy-sync-me` (+ redeploy da `pluggy-sync`).

---

## Tier 1 — Fundação (destrava o resto)

- [x] **Categorias em português + editar/mesclar** · P ✅ FEITO (onda 1)
  Tela `/categorias`: criar, renomear, mesclar duplicadas, remover (com
  contagem de uso). Na tela Transações, a categoria virou um select editável
  pra recategorizar na hora. Sem migration — usa a tabela `categories`.

- [ ] **Regras de categorização automática** · M
  "Descrição contém IFOOD → Alimentação". Aplicadas no sync e retroativas.
  Reduz o trabalho manual a quase zero e mantém os dados limpos sozinho.
  *Encaixa:* tabela `category_rules` + aplicar na Edge Function `pluggy-sync`.

---

## Tier 2 — Maior impacto no comportamento

- [ ] **Orçamento por categoria (limites)** · M
  Define um teto mensal por categoria (ex.: Lazer R$150) e vê a barra encher
  conforme gasta. É a ferramenta nº 1 pra **parar de estourar** num orçamento
  apertado — o gasto vira visível *antes* do fim do mês.
  *Encaixa:* tabela `budgets` + seção no Dashboard.

- [ ] **"Sobra do mês" / quanto posso gastar** · P
  Um número no topo: receita − fixas − parcelas do mês − já gasto = **o que
  ainda dá pra torrar com tranquilidade**. Transforma o app de "espelho do
  passado" em "guia do presente".
  *Encaixa:* KPI novo no Dashboard (reusa dados que já temos).

- [ ] **Meta de reserva de emergência** · M
  Você já manda R$1.050/mês pra reserva. Dar um **alvo** (ex.: 6× seus gastos
  fixos) com barra de progresso e "faltam X meses" transforma um hábito solto
  em objetivo mensurável — e mostra quando você pode aliviar esse aporte.
  *Encaixa:* tabela `goals` + card no Dashboard.

---

## Tier 3 — Controle e visão

- [ ] **Alertas** · M
  Conta a vencer nos próximos dias · categoria estourando o orçamento · saldo
  projetado ficando negativo. Aviso é o que evita a multa/juros antes de doer.
  *Encaixa:* banner no Dashboard + (depois) e-mail via Edge Function.

- [ ] **Comparativo mês a mês / tendência** · M
  "Gastei 20% a mais em Mercado que a média dos últimos 3 meses." Ver a
  **direção** (piorando/melhorando) importa mais que o número isolado do mês.
  *Encaixa:* view SQL agregando por mês + gráfico de barras.

- [ ] **Saldo consolidado das contas** · P
  O Pluggy já devolve o saldo de cada conta — mostrar o total real hoje, num
  lugar só. Simples e você passa a abrir o app em vez do app do banco.
  *Encaixa:* guardar `balance` em `accounts` no sync + KPI.

- [ ] **Visão da fatura do cartão** · M
  Separar o que é fatura de cartão (compras + parcelas) do dinheiro em conta.
  Como você compra parcelado, ver a fatura fechando ajuda a não tomar susto.
  *Encaixa:* filtro/agrupamento por conta tipo "cartão" nas Transações.

---

## Tier 4 — Conveniência e automação

- [ ] **Botão "sincronizar agora"** · P
  Puxar o extrato na hora, sem depender do cron (nem do curl). Pura UX.
  *Encaixa:* botão no app chamando uma função (com verificação de dono).

- [ ] **Detectar recorrências automaticamente** · G
  O app olha o histórico e sugere: "isso parece uma assinatura mensal, quer
  virar fixa?". Menos cadastro manual, projeção mais fiel.
  *Encaixa:* heurística sobre `transactions` + sugestão na tela Projeção.

- [ ] **Notificação por e-mail** · M
  Resumo semanal + aviso de conta a vencer chegando na caixa de entrada.
  *Encaixa:* Edge Function agendada (pg_cron) enviando e-mail.

- [ ] **Relatório/exportação mensal** · P
  Fechamento do mês em PDF/CSV pra guardar ou comparar. Bom pra quem vem de
  planilha e quer o histórico.
  *Encaixa:* geração client-side ou Edge Function.

---

## Resumo visual da prioridade

```
IMPACTO ▲
  alto  │  Orçamento     Sobra do mês
        │  Categorias    Meta reserva
        │  Alertas
  médio │  Tendência     Fatura cartão
        │  Recorrências  Saldo consolidado
  baixo │  Sync agora    Relatório     E-mail
        └───────────────────────────────────▶ ESFORÇO
            baixo            médio         alto
```

Comece pelo canto superior-esquerdo (muito impacto, pouco esforço).
