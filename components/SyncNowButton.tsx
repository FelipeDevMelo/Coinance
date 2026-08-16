"use client";

import { useState } from "react";
import { syncNow } from "@/lib/pluggy";

// Dispara o sync do próprio usuário sem esperar o cron (2x/dia).
export default function SyncNowButton({ onSynced }: { onSynced?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function go() {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const n = await syncNow();
      setMsg(`${n} transação(ões) sincronizada(s).`);
      onSynced?.();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      <button onClick={go} disabled={busy} className="nb-btn nb-btn-ghost px-3 py-2 text-sm">
        {busy ? "Sincronizando…" : "↻ Sincronizar agora"}
      </button>
      {msg && (
        <p className="border-2 border-good bg-good/10 px-2 py-0.5 text-xs font-bold text-good">
          {msg}
        </p>
      )}
      {err && (
        <p className="border-2 border-critical bg-critical/10 px-2 py-0.5 text-xs font-bold text-critical">
          {err}
        </p>
      )}
    </div>
  );
}
