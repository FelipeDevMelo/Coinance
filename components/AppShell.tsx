"use client";

import MobileNav from "@/components/MobileNav";

// Casca responsiva: no celular é uma coluna com barra de abas fixa embaixo
// (app nativo); a partir de lg vira sidebar fixa à esquerda + área de conteúdo
// larga, pra aproveitar a tela do PC.
export default function AppShell({
  email,
  onSignOut,
  children,
}: {
  email?: string;
  onSignOut: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen lg:pl-64">
      <MobileNav email={email} onSignOut={onSignOut} />
      <main className="mx-auto w-full max-w-md px-4 pb-[calc(88px+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))] sm:max-w-3xl sm:px-6 lg:max-w-6xl lg:px-10 lg:pb-12 lg:pt-10">
        {children}
      </main>
    </div>
  );
}
