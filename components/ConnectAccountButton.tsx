"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { getConnectToken, registerItem } from "@/lib/pluggy";
import { tr } from "@/lib/i18n";

// The Pluggy SDK touches `window` at module load → load it client-only
// (ssr:false), otherwise Next's prerender breaks.
const PluggyConnect = dynamic(
  () => import("react-pluggy-connect").then((m) => m.PluggyConnect),
  { ssr: false }
);

// "Connect account" button: fetches the token, opens the Pluggy widget and, on
// success, registers the accounts via pluggy-connect. The statement itself
// only shows up after pluggy-sync runs (scheduled twice a day).
export default function ConnectAccountButton({
  onConnected,
}: {
  onConnected?: () => void;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Sandbox enables Pluggy's test banks (set NEXT_PUBLIC_PLUGGY_SANDBOX=true).
  const includeSandbox = process.env.NEXT_PUBLIC_PLUGGY_SANDBOX === "true";

  async function start() {
    setError(null);
    setStatus(null);
    setLoading(true);
    try {
      setToken(await getConnectToken());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleSuccess(data: { item: { id: string } }) {
    setToken(null);
    setStatus(tr("Registering accounts…", "Registrando contas…"));
    try {
      const n = await registerItem(data.item.id);
      setStatus(
        tr(
          `${n} account(s) connected. Your statement will appear on the next sync.`,
          `${n} conta(s) conectada(s). O extrato aparece na próxima sincronização.`
        )
      );
      onConnected?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus(null);
    }
  }

  // Dark is the default; the light variant is the `.light` class.
  const dark =
    typeof document !== "undefined" &&
    !document.documentElement.classList.contains("light");

  return (
    <div className="flex flex-col items-start gap-1.5">
      <button
        onClick={start}
        disabled={loading}
        className="nb-btn nb-btn-primary px-4 py-2 text-sm"
      >
        {loading ? tr("Opening…", "Abrindo…") : tr("+ Connect account", "+ Conectar conta")}
      </button>

      {status && (
        <p className="border-2 border-good bg-good/10 px-2 py-0.5 text-xs font-bold text-good">
          {status}
        </p>
      )}
      {error && (
        <p className="border-2 border-critical bg-critical/10 px-2 py-0.5 text-xs font-bold text-critical">
          {error}
        </p>
      )}

      {token && (
        <PluggyConnect
          connectToken={token}
          includeSandbox={includeSandbox}
          theme={dark ? "dark" : "light"}
          onSuccess={handleSuccess}
          onError={(err) =>
            setError(err.message || tr("Error connecting to the bank.", "Erro ao conectar com o banco."))
          }
          onClose={() => setToken(null)}
        />
      )}
    </div>
  );
}
