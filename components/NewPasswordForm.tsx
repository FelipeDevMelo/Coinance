"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { tr } from "@/lib/i18n";

// Shown after following a "reset password" email link.
export default function NewPasswordForm({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const { error } = await supabase!.auth.updateUser({ password });
    setBusy(false);
    if (error) setErr(error.message);
    else onDone();
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <form onSubmit={submit} className="nb-card flex w-full max-w-sm flex-col gap-3 p-6 shadow-brutal-lg">
        <h1 className="text-lg font-black uppercase tracking-tight">{tr("New password", "Nova senha")}</h1>
        <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={tr("at least 8 characters", "pelo menos 8 caracteres")} className="nb-input px-3 py-2.5 text-sm" />
        <button type="submit" disabled={busy} className="nb-btn nb-btn-primary px-3 py-2.5 text-sm">
          {busy ? tr("Saving…", "Salvando…") : tr("Save password", "Salvar senha")}
        </button>
        {err && <p className="border-2 border-critical bg-critical/10 px-2 py-0.5 text-xs font-bold text-critical">{err}</p>}
      </form>
    </div>
  );
}
