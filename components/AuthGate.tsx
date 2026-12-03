"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import AppShell from "@/components/AppShell";
import NewPasswordForm from "@/components/NewPasswordForm";
import { initTheme } from "@/lib/theme";

// Public sign-up is opt-in (also requires enabling it in Supabase Auth).
const SIGNUP = process.env.NEXT_PUBLIC_ALLOW_SIGNUP === "true";

// Authentication gate. Until there is a session it shows the email + password
// login. Once authenticated it mounts the app shell (AppShell) around the
// screens — so queries go out with the user's JWT and RLS lets them through.
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [recovering, setRecovering] = useState(false);
  const pathname = usePathname();

  // Apply the saved theme (dark is the default) already on the login screen.
  useEffect(() => {
    initTheme();
  }, []);

  useEffect(() => {
    if (!supabase) {
      setSession(null);
      return;
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      // Arrived through a "reset password" email link.
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // The privacy notice must be readable before signing up.
  if (pathname === "/privacy" && !session) return <main className="px-4 py-8">{children}</main>;
  if (!supabase) return <ConfigWarning />;
  if (session === undefined) return <Centered>Loading…</Centered>;
  if (!session) return <LoginForm />;
  if (recovering) return <NewPasswordForm onDone={() => setRecovering(false)} />;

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
  const [signup, setSignup] = useState(false);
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
    const { data, error } = signup
      ? await supabase!.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        })
      : await supabase!.auth.signInWithPassword({ email, password });
    setLoading(false);
    // With email confirmation on, sign-up returns no session yet.
    if (!error && signup && !data.session) {
      setNotice(`Check ${email} to confirm your account.`);
    }
    // onAuthStateChange in AuthGate takes over rendering once signed in.
    if (error) {
      setErr(
        /invalid login credentials/i.test(error.message)
          ? "Incorrect email or password."
          : error.message
      );
    }
  }

  // Safety net: sends ONE reset email, only if the password was forgotten.
  async function forgot() {
    if (!email) return setErr("Enter your email first.");
    setErr(null);
    setNotice(null);
    const { error } = await supabase!.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) setErr(error.message);
    else setNotice(`We sent a password reset link to ${email}.`);
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="nb-card w-full max-w-sm p-6 shadow-brutal-lg">
        <h1 className="inline-block border-2 border-border-strong bg-accent px-2.5 py-1 text-lg font-black uppercase tracking-tight text-accent-ink">
          {signup ? "Create account" : "Sign in"}
        </h1>
        <p className="mb-5 mt-3 text-sm text-ink-2">
          {signup ? "Choose an email and a password." : "Sign in with your email and password."}
        </p>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            className="nb-input px-3 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            autoComplete={signup ? "new-password" : "current-password"}
            minLength={signup ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="password"
            className="nb-input px-3 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="nb-btn nb-btn-primary px-3 py-2.5 text-sm"
          >
            {loading ? "Please wait…" : signup ? "Create account" : "Sign in"}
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
            Forgot password
          </button>

          {SIGNUP && (
            <button
              type="button"
              onClick={() => {
                setSignup(!signup);
                setErr(null);
                setNotice(null);
              }}
              className="self-start text-xs font-semibold uppercase tracking-wide text-accent underline underline-offset-2"
            >
              {signup ? "I already have an account" : "Create an account"}
            </button>
          )}
          <Link href="/privacy" className="self-start text-xs text-muted underline underline-offset-2">
            Privacy notice
          </Link>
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
          Supabase is not configured
        </h1>
        <p className="mt-3 text-sm text-ink-2">
          Create a{" "}
          <code className="border-2 border-hairline bg-surface-2 px-1 py-0.5 text-xs font-bold">
            .env.local
          </code>{" "}
          file in the project root with:
        </p>
        <pre className="mt-3 overflow-x-auto border-2 border-hairline bg-surface-2 p-3 text-xs font-semibold text-ink-2">
{`NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...`}
        </pre>
        <p className="mt-3 text-xs text-muted">
          Get both values in Project Settings → API in the Supabase dashboard,
          then restart <code>npm run dev</code>.
        </p>
      </div>
    </div>
  );
}
