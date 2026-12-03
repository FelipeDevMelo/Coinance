// pluggy-sync — SCHEDULED Edge Function (pg_cron, twice a day).
// Syncs the Pluggy owner's accounts (see _shared/owner.ts). Protected by a header:
// only whoever holds an admin key (the cron) can trigger it.
//
// Deploy: supabase functions deploy pluggy-sync --no-verify-jwt

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { pluggyAuth } from "../_shared/pluggy.ts";
import { syncAccounts } from "../_shared/sync.ts";
import { pluggyOwnerId } from "../_shared/owner.ts";

Deno.serve(async (req) => {
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (!(await hasAdminAccess(req, serviceKey))) {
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

// A project can have more than one valid admin key (legacy service_role JWT and
// sb_secret_ keys), so besides an exact match, ask Supabase Auth whether the
// caller's key can use the admin API. Public keys and user tokens can't.
async function hasAdminAccess(req: Request, serviceKey: string): Promise<boolean> {
  const token = req.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return false;
  if (token === serviceKey) return true;
  const caller = createClient(Deno.env.get("SUPABASE_URL")!, token, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await caller.auth.admin.listUsers({ page: 1, perPage: 1 });
  return !error;
}

function json(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
