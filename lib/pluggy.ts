import { supabase } from "./supabase";

// Calls to the pluggy-connect Edge Function. functions.invoke already attaches
// the session access token as Authorization → the backend resolves the user_id.

function client() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

/** Short-lived token to open the Pluggy Connect widget. */
export async function getConnectToken(): Promise<string> {
  const { data, error } = await client().functions.invoke("pluggy-connect", {
    method: "GET",
  });
  if (error) throw await friendly(error);
  return data.connectToken as string;
}

/** Registers the connected item's accounts. Returns how many accounts were added. */
export async function registerItem(itemId: string): Promise<number> {
  const { data, error } = await client().functions.invoke("pluggy-connect", {
    method: "POST",
    body: { itemId },
  });
  if (error) throw await friendly(error);
  return (data.accounts as number) ?? 0;
}

/** Triggers the signed-in user's sync right now. Returns how many transactions came in. */
export async function syncNow(): Promise<number> {
  const { data, error } = await client().functions.invoke("pluggy-sync-me", {
    method: "POST",
  });
  if (error) throw await friendly(error);
  if (!data.ok) throw new Error(data.error ?? "Sync failed.");
  return (data.upserted as number) ?? 0;
}

// FunctionsHttpError carries the Response in .context — extract the message from the body.
async function friendly(error: unknown): Promise<Error> {
  const e = error as { context?: Response; message?: string };
  if (e?.context && typeof e.context.json === "function") {
    try {
      const body = await e.context.json();
      if (body?.error) return new Error(body.error);
    } catch {
      /* non-JSON body, ignore */
    }
  }
  return error instanceof Error ? error : new Error(String(error));
}
