"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import AppShell from "@/components/AppShell";

// Portão de autenticação. Enquanto não houver sessão, mostra o login por
// e-mail + senha. Autenticado, monta a casca mobile (AppShell) ao redor das
// telas — então as queries já saem com o JWT do usuário e o RLS deixa passar.
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  // Aplica o tema salvo (dark é o default) já no login, não só no app.
  useEffect(() => {
    const isLight = localStorage.getItem("theme") === "light";
    document.documentElement.classList.toggle("light", isLight);
  }, []);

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
    <AppShell
      email={session.user.email}
      onSignOut={() => supabase!.auth.signOut()}
    >
      {children}
    </AppShell>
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
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    setNotice(null);
    const { error } = await supabase!.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    // onAuthStateChange no AuthGate assume o render quando entra.
    if (error) {
      setErr(
        /invalid login credentials/i.test(error.message)
          ? "E-mail ou senha incorretos."
          : error.message
      );
    }
  }

  // Rede de segurança: manda UM e-mail de redefinição só se esquecer a senha.
  async function forgot() {
    if (!email) return setErr("Digite o e-mail primeiro.");
    setErr(null);
    setNotice(null);
    const { error } = await supabase!.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) setErr(error.message);
    else setNotice(`Enviamos um link pra redefinir a senha em ${email}.`);
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="nb-card w-full max-w-sm p-6 shadow-brutal-lg">
        <h1 className="inline-block border-2 border-border-strong bg-accent px-2.5 py-1 text-lg font-black uppercase tracking-tight text-accent-ink">
          Entrar
        </h1>
        <p className="mb-5 mt-3 text-sm text-ink-2">
          Entre com seu e-mail e senha.
        </p>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@email.com"
            className="nb-input px-3 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="senha"
            className="nb-input px-3 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="nb-btn nb-btn-primary px-3 py-2.5 text-sm"
          >
            {loading ? "Entrando…" : "Entrar"}
          </button>

          {err && (
            <p className="border-2 border-critical bg-critical/10 px-2 py-0.5 text-xs font-bold text-critical">
              {err}
            </p>
          )}
          {notice && (
            <p className="border-2 border-good bg-good/10 px-2 py-0.5 text-xs font-bold text-good">
              {notice}
            </p>
          )}

          <button
            type="button"
            onClick={forgot}
            className="mt-1 self-start text-xs font-semibold uppercase tracking-wide text-muted underline underline-offset-2 hover:text-ink"
          >
            Esqueci a senha
          </button>
        </form>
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
