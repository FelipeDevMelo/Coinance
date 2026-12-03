"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { applyTheme } from "@/lib/theme";

// Main tabs of the bottom bar (native-app pattern: few, the most used).
const TABS = [
  { href: "/", label: "Home", icon: IconHome },
  { href: "/transactions", label: "Transactions", icon: IconList },
  { href: "/forecast", label: "Forecast", icon: IconTrend },
];

// Secondary items live in the "More" menu (bottom sheet).
const MORE = [
  { href: "/budget", label: "Budget" },
  { href: "/goals", label: "Goals" },
  { href: "/categories", label: "Categories" },
  { href: "/account", label: "Account" },
];

export default function MobileNav({
  email,
  onSignOut,
}: {
  email?: string;
  onSignOut: () => void;
}) {
  const pathname = usePathname();
  const [sheet, setSheet] = useState(false);
  const [light, setLight] = useState(false);

  useEffect(() => {
    setLight(document.documentElement.classList.contains("light"));
  }, []);

  // Close the sheet when the route changes.
  useEffect(() => {
    setSheet(false);
  }, [pathname]);

  const toggleTheme = () => {
    const next = !light;
    setLight(next);
    applyTheme(next);
    localStorage.setItem("theme", next ? "light" : "dark");
  };

  const moreActive = MORE.some((m) => m.href === pathname);

  return (
    <>
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r-2 border-border-strong bg-surface p-5 lg:flex">
        <span className="nb-mark mb-8 text-lg font-black uppercase tracking-tight text-ink">
          Coinance
        </span>
        <nav className="flex flex-col gap-2">
          {[...TABS, ...MORE.map((m) => ({ ...m, icon: null }))].map((t) => {
            const active = pathname === t.href;
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`relative flex items-center gap-3 border-2 px-3 py-2.5 text-sm font-black uppercase tracking-wide ${
                  active
                    ? "border-border-strong bg-surface-2 text-accent shadow-brutal-sm"
                    : "border-transparent text-ink-2 hover:border-hairline hover:bg-surface-2"
                }`}
              >
                {t.icon ? <t.icon /> : <span className="h-[22px] w-[22px] p-1"><span className={`block h-full w-full border-2 border-border-strong ${active ? "bg-accent" : ""}`} /></span>}
                {t.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto">
          <button
            onClick={toggleTheme}
            className="nb-btn nb-btn-ghost mb-2 w-full px-3 py-2.5 text-xs"
          >
            {light ? "☾ Dark theme" : "☀ Light theme"}
          </button>
          {email && (
            <p className="mb-2 truncate px-1 text-[11px] font-semibold text-muted">
              {email}
            </p>
          )}
          <button
            onClick={onSignOut}
            className="nb-btn w-full border-critical bg-critical/10 px-3 py-2.5 text-xs text-critical"
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* "More" bottom sheet (mobile) */}
      {sheet && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end lg:hidden">
          <button
            aria-label="Close"
            onClick={() => setSheet(false)}
            className="absolute inset-0 bg-black/60"
          />
          <div className="relative mx-auto w-full max-w-md sm:max-w-xl border-t-4 border-accent bg-surface px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 shadow-[0_-6px_0_0_var(--shadow)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="nb-mark text-sm font-black uppercase tracking-tight text-ink">
                More
              </span>
              <button
                onClick={() => setSheet(false)}
                className="nb-btn nb-btn-ghost px-2.5 py-1 text-[11px]"
              >
                Close
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {MORE.map((m) => {
                const active = pathname === m.href;
                return (
                  <Link
                    key={m.href}
                    href={m.href}
                    className={`flex items-center gap-2.5 border-2 px-3 py-3 text-sm font-bold uppercase tracking-wide ${
                      active
                        ? "border-border-strong bg-surface-2 text-ink shadow-brutal-sm"
                        : "border-hairline text-ink-2"
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 border-2 border-border-strong ${
                        active ? "bg-accent" : "bg-transparent"
                      }`}
                    />
                    {m.label}
                  </Link>
                );
              })}
            </div>

            <div className="my-3 border-t-2 border-hairline" />

            <button
              onClick={toggleTheme}
              className="nb-btn nb-btn-ghost mb-2 w-full px-3 py-3 text-xs"
            >
              {light ? "☾ Dark theme" : "☀ Light theme"}
            </button>

            {email && (
              <p className="mb-2 truncate px-1 text-[11px] font-semibold text-muted">
                {email}
              </p>
            )}
            <button
              onClick={onSignOut}
              className="nb-btn w-full border-critical bg-critical/10 px-3 py-3 text-xs text-critical"
            >
              Sign out
            </button>
          </div>
        </div>
      )}

      {/* Fixed tab bar */}
      <nav className="fixed bottom-0 left-0 z-30 w-full border-t-2 lg:hidden border-border-strong bg-surface pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-xl items-stretch">
          {TABS.map((t) => {
            const active = pathname === t.href;
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-black uppercase tracking-wide active:translate-y-0.5 ${
                  active ? "text-accent" : "text-muted"
                }`}
              >
                {active && (
                  <span className="absolute inset-x-3 top-0 h-1 bg-accent" />
                )}
                <t.icon />
                {t.label}
              </Link>
            );
          })}

          <button
            onClick={() => setSheet((s) => !s)}
            className={`relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-black uppercase tracking-wide active:translate-y-0.5 ${
              moreActive || sheet ? "text-accent" : "text-muted"
            }`}
          >
            {moreActive && (
              <span className="absolute inset-x-3 top-0 h-1 bg-accent" />
            )}
            <IconMore />
            More
          </button>
        </div>
      </nav>
    </>
  );
}

// ── Icons (inline SVG, inherit currentColor) ──────────────────────────
function IconHome() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
    </svg>
  );
}
function IconList() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h10" />
    </svg>
  );
}
function IconTrend() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M17 7h4v4" />
    </svg>
  );
}
function IconMore() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="3.5" width="7" height="7" />
      <rect x="13.5" y="3.5" width="7" height="7" />
      <rect x="3.5" y="13.5" width="7" height="7" />
      <rect x="13.5" y="13.5" width="7" height="7" />
    </svg>
  );
}
