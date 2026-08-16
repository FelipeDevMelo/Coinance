"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

// Portão de autenticação. Enquanto não houver sessão, mostra o login por
// magic link. As telas (children) só montam autenticadas — então as queries
// já saem com o JWT do usuário e o RLS deixa passar as linhas dele.
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (!supabase) {
      setSession(null);
      return;
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) =>
      setSession(s)
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!supabase) return <ConfigWarning />;
  if (session === undefined) return <Centered>Carregando…</Centered>;
  if (!session) return <LoginForm />;

  return (
    <>
      <div className="mb-4 flex items-center justify-end gap-3 text-xs text-muted">
        <span className="tnum font-semibold">{session.user.email}</span>
        <button
          onClick={() => supabase!.auth.signOut()}
          className="nb-btn nb-btn-ghost px-2.5 py-1 text-[11px]"
        >
          Sair
        </button>
      </div>
      {children}
    </>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center text-sm text-muted">
      {children}
    </div>
  );
}

function LoginForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    const { error } = await supabase!.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    setLoading(false);
    if (error) setErr(error.message);
    else setSent(true);
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="nb-card w-full max-w-sm p-6 shadow-brutal-lg">
        <h1 className="inline-block border-2 border-border-strong bg-accent px-2.5 py-1 text-lg font-black uppercase tracking-tight text-accent-ink">
          Entrar
        </h1>
        <p className="mb-5 mt-3 text-sm text-ink-2">
          Enviamos um link de acesso pro seu e-mail — sem senha.
        </p>

        {sent ? (
          <div className="border-2 border-good bg-good/10 p-4 text-sm text-ink-2">
            Link enviado para{" "}
            <span className="font-bold text-ink">{email}</span>. Abra o e-mail
            nesta máquina pra entrar.
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@email.com"
              className="nb-input px-3 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="nb-btn nb-btn-primary px-3 py-2.5 text-sm"
            >
              {loading ? "Enviando…" : "Enviar link de acesso"}
            </button>
            {err && (
              <p className="border-2 border-critical bg-critical/10 px-2 py-0.5 text-xs font-bold text-critical">
                {err}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

function ConfigWarning() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="nb-card w-full max-w-md p-6 shadow-brutal-lg">
        <h1 className="inline-block border-2 border-critical bg-critical/10 px-2.5 py-1 text-lg font-black uppercase tracking-tight text-critical">
          Falta configurar o Supabase
        </h1>
        <p className="mt-3 text-sm text-ink-2">
          Crie um arquivo{" "}
          <code className="border-2 border-hairline bg-surface-2 px-1 py-0.5 text-xs font-bold">
            .env.local
          </code>{" "}
          na raiz do projeto com:
        </p>
        <pre className="mt-3 overflow-x-auto border-2 border-hairline bg-surface-2 p-3 text-xs font-semibold text-ink-2">
{`NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...`}
        </pre>
        <p className="mt-3 text-xs text-muted">
          Pegue os dois em Project Settings → API no painel do Supabase e
          reinicie o <code>npm run dev</code>.
        </p>
      </div>
    </div>
  );
}
