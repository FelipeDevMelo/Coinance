"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/projecao", label: "Projeção" },
  { href: "/transacoes", label: "Transações" },
  { href: "/orcamento", label: "Orçamento" },
  { href: "/metas", label: "Metas" },
  { href: "/categorias", label: "Categorias" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [light, setLight] = useState(false);

  // Dark é o default do design. `.light` é a variante brutalista opcional,
  // persistida no navegador (app real — localStorage é ok aqui).
  useEffect(() => {
    const isLight = localStorage.getItem("theme") === "light";
    setLight(isLight);
    document.documentElement.classList.toggle("light", isLight);
  }, []);

  const toggle = () => {
    const next = !light;
    setLight(next);
    document.documentElement.classList.toggle("light", next);
    localStorage.setItem("theme", next ? "light" : "dark");
  };

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r-2 border-hairline bg-surface px-4 py-6">
      <div className="relative mb-10 border-2 border-border-strong bg-accent px-3 py-3 shadow-brutal-sm">
        <span className="absolute -right-2 -top-2 flex h-6 w-6 rotate-6 items-center justify-center border-2 border-border-strong bg-surface-1 text-sm font-black text-accent">
          ✳
        </span>
        <div className="text-xl font-black uppercase tracking-tight text-accent-ink">
          Finanças
        </div>
        <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent-ink/70">
          MVP pessoal
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-3">
        {NAV.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 border-2 px-3 py-2.5 text-sm font-bold uppercase tracking-wide transition-all ${
                active
                  ? "border-border-strong bg-surface-2 text-ink shadow-brutal-sm"
                  : "border-transparent text-ink-2 hover:border-hairline hover:bg-surface-2 hover:text-ink"
              }`}
            >
              <span
                className={`h-2.5 w-2.5 shrink-0 border-2 border-border-strong transition-colors ${
                  active ? "bg-accent" : "bg-transparent"
                }`}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* adorno: faixa de quadradinhos + sticker de versão */}
      <div className="mt-4 flex items-center gap-1.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <span
            key={i}
            className="h-2.5 w-2.5 border-2 border-hairline"
            style={{ background: i % 2 === 0 ? "var(--accent)" : "transparent" }}
          />
        ))}
      </div>

      <button
        onClick={toggle}
        className="nb-btn nb-btn-ghost mt-4 px-3 py-2 text-xs"
      >
        {light ? "☾ Tema escuro" : "☀ Tema claro"}
      </button>
    </aside>
  );
}
