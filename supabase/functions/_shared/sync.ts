// Núcleo do sync, compartilhado entre:
//  - pluggy-sync     (agendado, TODOS os usuários, auth por service key)
//  - pluggy-sync-me  (sob demanda, UM usuário, auth por JWT)
// Aplica as regras de categorização do usuário; se nenhuma casar, usa a
// categoria do Pluggy (criando sob demanda).

import { pluggyTransactions } from "./pluggy.ts";

const PALETTE = [
  "--series-1", "--series-2", "--series-3", "--series-4",
  "--series-5", "--series-6", "--series-7", "--series-8",
];
const LOOKBACK_DAYS = 90;

interface Acc {
  id: string;
  user_id: string;
  pluggy_account_id: string;
}

// deno-lint-ignore no-explicit-any
export async function syncAccounts(supabase: any, apiKey: string, accounts: Acc[]) {
  const to = new Date().toISOString().slice(0, 10);
  const from = new Date(Date.now() - LOOKBACK_DAYS * 86400_000)
    .toISOString()
    .slice(0, 10);

  let upserted = 0;

  for (const acc of accounts) {
    const txs = await pluggyTransactions(apiKey, acc.pluggy_account_id, from, to);
    if (txs.length === 0) {
      await touch(supabase, acc.id);
      continue;
    }

    // Categorias existentes do usuário (pluggy_category -> id).
    const { data: cats } = await supabase
      .from("categories")
      .select("id,pluggy_category")
      .eq("user_id", acc.user_id);
    const byPluggy = new Map<string, string>();
    let catCount = cats?.length ?? 0;
    for (const c of cats ?? []) {
      if (c.pluggy_category) byPluggy.set(c.pluggy_category, c.id);
    }

    // Regras "descrição contém X -> categoria Y" (têm prioridade).
    const { data: ruleRows } = await supabase
      .from("category_rules")
      .select("match_text,category_id")
      .eq("user_id", acc.user_id);
    const rules = (ruleRows ?? []).map((r: { match_text: string; category_id: string }) => ({
      text: String(r.match_text).toLowerCase(),
      categoryId: r.category_id,
    }));

    const rows = [];
    for (const t of txs) {
      const desc = (t.description ?? "").toLowerCase();
      let categoryId: string | undefined;

      // 1) regra do usuário
      const hit = rules.find((r: { text: string }) => desc.includes(r.text));
      if (hit) {
        categoryId = hit.categoryId;
      } else {
        // 2) categoria do Pluggy (cria sob demanda)
        const label = (t.category ?? "Outros").trim() || "Outros";
        categoryId = byPluggy.get(label);
        if (!categoryId) {
          const { data: created, error } = await supabase
            .from("categories")
            .upsert(
              {
                user_id: acc.user_id,
                name: label,
                pluggy_category: label,
                series_var: PALETTE[catCount % PALETTE.length],
              },
              { onConflict: "user_id,name" }
            )
            .select("id")
            .single();
          if (error) throw error;
          categoryId = created!.id;
          byPluggy.set(label, categoryId);
          catCount++;
        }
      }

      const isCredit = t.type ? t.type === "CREDIT" : t.amount > 0;
      rows.push({
        user_id: acc.user_id,
        account_id: acc.id,
        category_id: categoryId,
        date: (t.date ?? to).slice(0, 10),
        description: t.description ?? "—",
        amount: Math.abs(t.amount),
        type: isCredit ? "income" : "expense",
        pluggy_transaction_id: t.id,
        pluggy_category_raw: t.category ?? null,
      });
    }

    const { error } = await supabase
      .from("transactions")
      .upsert(rows, { onConflict: "pluggy_transaction_id" });
    if (error) throw error;
    upserted += rows.length;

    await touch(supabase, acc.id);
  }

  return upserted;
}

// deno-lint-ignore no-explicit-any
async function touch(supabase: any, accountId: string) {
  await supabase
    .from("accounts")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("id", accountId);
}
