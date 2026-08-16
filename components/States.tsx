// Estados de carregamento e erro reaproveitados pelas telas client-side.

export function Loading({ label = "Carregando…" }: { label?: string }) {
  return (
    <div className="mx-auto flex max-w-5xl items-center gap-3 py-16 text-sm font-bold uppercase tracking-wide text-muted">
      <span className="h-3 w-3 animate-pulse border-2 border-border-strong bg-accent" />
      {label}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-5xl">
      <div className="nb-card border-critical p-5">
        <div className="mb-1 inline-block border-2 border-critical bg-critical/10 px-2 py-0.5 text-xs font-black uppercase tracking-wide text-critical">
          Não deu pra carregar
        </div>
        <p className="mt-2 text-sm text-ink-2">{message}</p>
        <p className="mt-3 text-xs text-muted">
          Confira se o schema foi aplicado no Supabase e se o .env.local está preenchido.
        </p>
      </div>
    </div>
  );
}
