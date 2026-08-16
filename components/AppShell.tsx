"use client";

import MobileNav from "@/components/MobileNav";

// Casca do app mobile-nativo: coluna centralizada (max-w-md — vira um "frame de
// celular" no desktop), conteúdo rolável com espaço pra barra fixa de baixo.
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
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col">
      <main className="flex-1 px-4 pb-[calc(88px+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))]">
        {children}
      </main>
      <MobileNav email={email} onSignOut={onSignOut} />
    </div>
  );
}
