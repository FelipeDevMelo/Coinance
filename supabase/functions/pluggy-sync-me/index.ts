// pluggy-sync-me — ON-DEMAND sync for the signed-in user ("Sync now" button
// in the app). Authenticates with the user's JWT and syncs only their accounts.
//
// Deploy: supabase functions deploy pluggy-sync-me

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { pluggyAuth } from "../_shared/pluggy.ts";
import { syncAccounts } from "../_shared/sync.ts";
import { corsHeaders } from "../_shared/cors.ts";
import { isPluggyOwner } from "../_shared/owner.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "missing authentication" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: userData, error: uErr } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (uErr || !userData.user) return json({ error: "invalid user" }, 401);
    const userId = userData.user.id;
    if (!isPluggyOwner(userId)) {
      return json({ error: "bank sync is not available for this account" }, 403);
    }

    const apiKey = await pluggyAuth(
      Deno.env.get("PLUGGY_CLIENT_ID")!,
      Deno.env.get("PLUGGY_CLIENT_SECRET")!
    );

    const { data: accounts, error } = await supabase
      .from("accounts")
      .select("id,user_id,pluggy_account_id")
      .eq("user_id", userId)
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
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
