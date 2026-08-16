"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { getConnectToken, registerItem } from "@/lib/pluggy";

// O SDK do Pluggy toca `window` no carregamento do módulo → carrega só no
// client (ssr:false), senão o prerender do Next quebra.
const PluggyConnect = dynamic(
  () => import("react-pluggy-connect").then((m) => m.PluggyConnect),
  { ssr: false }
);

// Botão "Conectar conta": busca o token, abre o widget do Pluggy e, no
// sucesso, registra as contas via pluggy-connect. O extrato em si só aparece
// depois que o pluggy-sync rodar (agendado 2x/dia).
export default function ConnectAccountButton({
  onConnected,
}: {
  onConnected?: () => void;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Sandbox liga bancos de teste do Pluggy (defina NEXT_PUBLIC_PLUGGY_SANDBOX=true).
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
    setStatus("Registrando contas…");
    try {
      const n = await registerItem(data.item.id);
      setStatus(
        `${n} conta(s) conectada(s). O extrato aparece no próximo sync.`
      );
      onConnected?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus(null);
    }
  }

  // Dark é o default; a variante clara é a classe `.light`.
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
        {loading ? "Abrindo…" : "+ Conectar conta"}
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
            setError(err.message || "Erro na conexão com o banco.")
          }
          onClose={() => setToken(null)}
        />
      )}
    </div>
  );
}
