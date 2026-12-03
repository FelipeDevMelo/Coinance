// pluggy-connect — bank connection bootstrap (called by the frontend).
//   GET   → returns a connect token for the Pluggy Connect widget.
//   POST { itemId } → registers the connected item's accounts in `accounts`.
// Authenticates with the user's JWT (Authorization: Bearer <supabase access token>)
// and writes with the service role, pinning user_id = the signed-in user.
//
// Deploy: supabase functions deploy pluggy-connect

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  pluggyAuth,
  pluggyConnectToken,
  pluggyAccounts,
  pluggyItem,
} from "../_shared/pluggy.ts";
import { corsHeaders } from "../_shared/cors.ts";
import { isPluggyOwner } from "../_shared/owner.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "missing authentication" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Resolve the user from the JWT sent by the frontend.
    const { data: userData, error: uErr } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );
    if (uErr || !userData.user) return json({ error: "invalid user" }, 401);
    const userId = userData.user.id;
    if (!isPluggyOwner(userId)) {
      return json({ error: "bank sync is not available for this account" }, 403);
    }

    const apiKey = await pluggyAuth(
      Deno.env.get("PLUGGY_CLIENT_ID")!,
      Deno.env.get("PLUGGY_CLIENT_SECRET")!,
    );

    if (req.method === "GET") {
      const connectToken = await pluggyConnectToken(apiKey, {
        clientUserId: userId,
      });
      return json({ connectToken });
    }

    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const itemId = body.itemId as string | undefined;
      if (!itemId) return json({ error: "itemId is required" }, 400);

      const item = await pluggyItem(apiKey, itemId);
      const institution = item?.connector?.name ?? "Bank";
      const accounts = await pluggyAccounts(apiKey, itemId);

      const rows = accounts.map((a) => ({
        user_id: userId,
        name: a.marketingName ?? a.name,
        institution,
        pluggy_item_id: itemId,
        pluggy_account_id: a.id,
      }));

      const { error } = await supabase
        .from("accounts")
        .upsert(rows, { onConflict: "pluggy_account_id" });
      if (error) throw error;

      return json({ ok: true, accounts: rows.length });
    }

    return json({ error: "method not allowed" }, 405);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

function json(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
