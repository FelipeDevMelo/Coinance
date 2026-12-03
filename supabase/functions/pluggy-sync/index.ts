// pluggy-sync — SCHEDULED Edge Function (pg_cron, twice a day).
// Syncs the Pluggy owner's accounts (see _shared/owner.ts). Protected by a header:
// only whoever holds the service key (the cron) can trigger it.
//
// Deploy: supabase functions deploy pluggy-sync --no-verify-jwt

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { pluggyAuth } from "../_shared/pluggy.ts";
import { syncAccounts } from "../_shared/sync.ts";
import { pluggyOwnerId } from "../_shared/owner.ts";

Deno.serve(async (req) => {
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (req.headers.get("Authorization") !== `Bearer ${serviceKey}`) {
    return json({ error: "unauthorized" }, 401);
  }

  const ownerId = pluggyOwnerId();
  if (!ownerId) {
    return json({ ok: false, error: "PLUGGY_OWNER_USER_ID is not set" }, 500);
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
      .eq("user_id", ownerId)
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
