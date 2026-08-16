// Cliente mínimo da API do Pluggy (Open Finance).
// Docs: https://docs.pluggy.ai — base https://api.pluggy.ai
// O apiKey vale ~2h; cada invocação da função autentica de novo (barato).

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

// Token efêmero que o widget Pluggy Connect usa no frontend.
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
  amount: number; // Pluggy: negativo = saída
  date: string; // ISO
  category?: string;
  type?: "DEBIT" | "CREDIT";
}

// Puxa TODAS as páginas do período via GET /v2/transactions (cursor).
// from/to = "YYYY-MM-DD". A resposta traz `next` = caminho relativo com o
// cursor `after` (ou vazio quando acaba) — a gente só segue ele.
export async function pluggyTransactions(
  apiKey: string,
  accountId: string,
  from: string,
  to: string,
): Promise<PluggyTx[]> {
  const out: PluggyTx[] = [];
  // 1ª página; depois seguimos o `next` que o Pluggy devolve.
  // v2 usa dateFrom/dateTo (não from/to) e cursor `after` (sem pageSize).
  let query =
    `?accountId=${encodeURIComponent(accountId)}` +
    `&dateFrom=${from}&dateTo=${to}`;

  // Guarda de segurança contra loop (500/página → 100 páginas = 50k txs).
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
