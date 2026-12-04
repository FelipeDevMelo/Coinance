import { tr } from "@/lib/i18n";
// Loading and error states reused by the client-side screens.

export function Loading({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-16 text-sm font-bold uppercase tracking-wide text-muted">
      <span className="h-3 w-3 animate-pulse border-2 border-border-strong bg-accent" />
      {label ?? tr("Loading…", "Carregando…")}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div>
      <div className="nb-card border-critical p-5">
        <div className="mb-1 inline-block border-2 border-critical bg-critical/10 px-2 py-0.5 text-xs font-black uppercase tracking-wide text-critical">
          {tr("Couldn't load data", "Não foi possível carregar os dados")}
        </div>
        <p className="mt-2 text-sm text-ink-2">{message}</p>
        <p className="mt-3 text-xs text-muted">
          {tr("Check your connection and try again.", "Verifique sua conexão e tente novamente.")}
        </p>
      </div>
    </div>
  );
}
