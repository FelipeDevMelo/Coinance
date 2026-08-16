// pluggy-connect — bootstrap da conexão bancária (chamada pelo frontend).
//   GET   → devolve um connect token pro widget Pluggy Connect abrir.
//   POST { itemId } → registra as contas do item conectado em `accounts`.
// Autentica pelo JWT do usuário (Authorization: Bearer <supabase access token>)
// e grava com service role, fixando user_id = usuário logado.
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "sem autenticação" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Resolve o usuário a partir do JWT enviado pelo frontend.
    const { data: userData, error: uErr } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );
    if (uErr || !userData.user) return json({ error: "usuário inválido" }, 401);
    const userId = userData.user.id;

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
      if (!itemId) return json({ error: "itemId obrigatório" }, 400);

      const item = await pluggyItem(apiKey, itemId);
      const institution = item?.connector?.name ?? "Banco";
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

    return json({ error: "método não suportado" }, 405);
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
