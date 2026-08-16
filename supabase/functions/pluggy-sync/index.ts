// pluggy-sync — Edge Function AGENDADA (pg_cron 2x/dia).
// Sincroniza TODAS as contas de TODOS os usuários. Protegida por header:
// só quem tem a service key (o cron) dispara.
//
// Deploy: supabase functions deploy pluggy-sync --no-verify-jwt

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { pluggyAuth } from "../_shared/pluggy.ts";
import { syncAccounts } from "../_shared/sync.ts";

Deno.serve(async (req) => {
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (req.headers.get("Authorization") !== `Bearer ${serviceKey}`) {
    return json({ error: "não autorizado" }, 401);
  }

  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey);
    const apiKey = await pluggyAuth(
      Deno.env.get("PLUGGY_CLIENT_ID")!,
      Deno.env.get("PLUGGY_CLIENT_SECRET")!
    );

    const { data: accounts, error } = await supabase
      .from("accounts")
      .select("id,user_id,pluggy_account_id")
      .not("pluggy_account_id", "is", null);
    if (error) throw error;

    const upserted = await syncAccounts(supabase, apiKey, accounts ?? []);
    return json({ ok: true, accounts: accounts?.length ?? 0, upserted });
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
});

function json(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
