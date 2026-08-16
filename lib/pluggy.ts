import { supabase } from "./supabase";

// Chamadas à Edge Function pluggy-connect. functions.invoke já anexa o
// access token da sessão como Authorization → o backend resolve o user_id.

function client() {
  if (!supabase) throw new Error("Supabase não configurado.");
  return supabase;
}

/** Token efêmero pra abrir o widget Pluggy Connect. */
export async function getConnectToken(): Promise<string> {
  const { data, error } = await client().functions.invoke("pluggy-connect", {
    method: "GET",
  });
  if (error) throw await friendly(error);
  return data.connectToken as string;
}

/** Registra as contas do item conectado. Retorna quantas contas entraram. */
export async function registerItem(itemId: string): Promise<number> {
  const { data, error } = await client().functions.invoke("pluggy-connect", {
    method: "POST",
    body: { itemId },
  });
  if (error) throw await friendly(error);
  return (data.accounts as number) ?? 0;
}

/** Dispara o sync do próprio usuário na hora. Retorna quantas transações vieram. */
export async function syncNow(): Promise<number> {
  const { data, error } = await client().functions.invoke("pluggy-sync-me", {
    method: "POST",
  });
  if (error) throw await friendly(error);
  if (!data.ok) throw new Error(data.error ?? "Falha no sync.");
  return (data.upserted as number) ?? 0;
}

// FunctionsHttpError carrega a Response em .context — extrai a mensagem do corpo.
async function friendly(error: unknown): Promise<Error> {
  const e = error as { context?: Response; message?: string };
  if (e?.context && typeof e.context.json === "function") {
    try {
      const body = await e.context.json();
      if (body?.error) return new Error(body.error);
    } catch {
      /* corpo não-JSON, ignora */
    }
  }
  return error instanceof Error ? error : new Error(String(error));
}
