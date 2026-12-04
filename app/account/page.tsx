"use client";

import Link from "next/link";
import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { deleteMyAccount } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { tr } from "@/lib/i18n";

export default function Account() {
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const word = tr("DELETE", "EXCLUIR");

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    if (confirm !== word) return;
    setBusy(true);
    setErr(null);
    try {
      await deleteMyAccount();
      // The user no longer exists server-side → just drop the local session.
      await supabase?.auth.signOut({ scope: "local" });
      window.location.assign("/");
    } catch (e) {
      setErr((e as { message?: string }).message ?? String(e));
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title={tr("Account", "Conta")} />
      <p className="mb-4 text-sm">
        <Link href="/privacy" className="underline underline-offset-2">{tr("Privacy notice", "Aviso de privacidade")}</Link>
      </p>
      <form onSubmit={remove} className="nb-card flex max-w-md flex-col gap-3 p-5">
        <h2 className="text-sm font-black uppercase tracking-wide text-critical">{tr("Delete account", "Excluir conta")}</h2>
        <p className="text-sm text-ink-2">
          {tr("Permanently deletes your user and all your data: transactions, categories, recurring bills, installments, budgets and goals. This can't be undone.", "Apaga definitivamente seu usuário e todos os seus dados: transações, categorias, contas fixas, parcelamentos, orçamentos e metas. Não dá para desfazer.")}
        </p>
        <label className="text-xs font-bold text-muted">
          {tr(`Type ${word} to confirm`, `Digite ${word} para confirmar`)}
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} className="nb-input mt-1 w-full px-3 py-2 text-sm" />
        </label>
        <button type="submit" disabled={busy || confirm !== word} className="nb-btn border-critical bg-critical/10 px-3 py-2.5 text-xs text-critical disabled:opacity-50">
          {busy ? tr("Deleting…", "Excluindo…") : tr("Delete my account", "Excluir minha conta")}
        </button>
        {err && <p className="text-xs font-bold text-critical">{err}</p>}
      </form>
    </div>
  );
}
