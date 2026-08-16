// Keep-alive do Supabase free tier.
//
// O free tier pausa o projeto após ~7 dias SEM atividade externa. O pg_cron
// interno não conta (e para junto quando pausa). Como só uso o app 1x/mês,
// sempre estouraria esse limite. Esta rota faz uma consulta real ao banco;
// o Vercel Cron a chama todo dia (ver vercel.json), zerando o relógio de
// inatividade. É uma leitura inofensiva — RLS barra qualquer linha.

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return Response.json(
      { ok: false, reason: "env NEXT_PUBLIC_SUPABASE_* ausente" },
      { status: 500 }
    );
  }

  try {
    // Query real no PostgREST → toca o banco → conta como atividade.
    const r = await fetch(`${url}/rest/v1/categories?select=id&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    return Response.json({
      ok: r.ok,
      status: r.status,
      pingedAt: new Date().toISOString(),
    });
  } catch (e) {
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 502 }
    );
  }
}
