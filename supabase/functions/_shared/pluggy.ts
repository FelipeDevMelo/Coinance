// Minimal client for the Pluggy API (Open Finance).
// Docs: https://docs.pluggy.ai — base https://api.pluggy.ai
// The apiKey lasts ~2h; each function invocation authenticates again (cheap).

const BASE = "https://api.pluggy.ai";

export async function pluggyAuth(
  clientId: string,
  clientSecret: string,
): Promise<string> {
  const res = await fetch(`${BASE}/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clientId, clientSecret }),
  });
  if (!res.ok) throw new Error(`Pluggy /auth ${res.status}: ${await res.text()}`);
  const json = await res.json();
  return json.apiKey as string;
}

// Short-lived token the Pluggy Connect widget uses in the frontend.
export async function pluggyConnectToken(
  apiKey: string,
  opts: { itemId?: string; clientUserId?: string } = {},
): Promise<string> {
  const res = await fetch(`${BASE}/connect_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-KEY": apiKey },
    body: JSON.stringify(opts),
  });
  if (!res.ok) {
    throw new Error(`Pluggy /connect_token ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  return json.accessToken as string;
}

export interface PluggyItem {
  id: string;
  connector?: { name?: string };
}

export async function pluggyItem(apiKey: string, itemId: string): Promise<PluggyItem> {
  const res = await fetch(`${BASE}/items/${encodeURIComponent(itemId)}`, {
    headers: { "X-API-KEY": apiKey },
  });
  if (!res.ok) throw new Error(`Pluggy /items ${res.status}: ${await res.text()}`);
  return res.json();
}

export interface PluggyAccount {
  id: string;
  name: string;
  marketingName?: string;
  type: string;
}

export async function pluggyAccounts(
  apiKey: string,
  itemId: string,
): Promise<PluggyAccount[]> {
  const res = await fetch(
    `${BASE}/accounts?itemId=${encodeURIComponent(itemId)}`,
    { headers: { "X-API-KEY": apiKey } },
  );
  if (!res.ok) throw new Error(`Pluggy /accounts ${res.status}: ${await res.text()}`);
  const json = await res.json();
  return json.results ?? [];
}

export interface PluggyTx {
  id: string;
  description: string;
  amount: number; // Pluggy: negative = outflow
  date: string; // ISO
  category?: string;
  type?: "DEBIT" | "CREDIT";
}

// Pulls ALL pages of the period via GET /v2/transactions (cursor).
// from/to = "YYYY-MM-DD". The response carries `next` = a relative path with
// the `after` cursor (or empty when done) — we just follow it.
export async function pluggyTransactions(
  apiKey: string,
  accountId: string,
  from: string,
  to: string,
): Promise<PluggyTx[]> {
  const out: PluggyTx[] = [];
  // First page; then we follow the `next` Pluggy returns.
  // v2 uses dateFrom/dateTo (not from/to) and an `after` cursor (no pageSize).
  let query =
    `?accountId=${encodeURIComponent(accountId)}` +
    `&dateFrom=${from}&dateTo=${to}`;

  // Safety guard against loops (500/page → 100 pages = 50k txs).
  for (let guard = 0; query && guard < 100; guard++) {
    const res = await fetch(`${BASE}/v2/transactions${query}`, {
      headers: { "X-API-KEY": apiKey },
    });
    if (!res.ok) {
      throw new Error(`Pluggy /v2/transactions ${res.status}: ${await res.text()}`);
    }
    const json = await res.json();
    const results: PluggyTx[] = json.results ?? [];
    out.push(...results);
    query = typeof json.next === "string" && json.next ? json.next : "";
  }
  return out;
}
