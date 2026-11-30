// Supabase free-tier keep-alive.
//
// The free tier pauses a project after ~7 days WITHOUT external activity. The
// internal pg_cron doesn't count (and stops when the project pauses). If you
// only open the app occasionally, you'd hit that limit. This route makes a
// real query to the database; Vercel Cron calls it daily (see vercel.json),
// resetting the inactivity clock. It's a harmless read — RLS blocks every row.

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return Response.json(
      { ok: false, reason: "env NEXT_PUBLIC_SUPABASE_* missing" },
      { status: 500 }
    );
  }

  try {
    // Real query through PostgREST → touches the database → counts as activity.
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
