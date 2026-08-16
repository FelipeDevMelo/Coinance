// Header padrão de todas as telas: bloco de acento com o título + subtítulo,
// e um slot opcional (children) pra ações à direita. Uniformiza espaçamento
// e estilo entre as páginas.
export default function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="inline-block border-2 border-border-strong bg-accent px-3 py-1.5 text-2xl font-black uppercase tracking-tight text-accent-ink shadow-brutal-sm">
          {title}
        </h1>
        {children}
      </div>
      {subtitle && (
        <p className="mt-3 text-xs font-bold uppercase tracking-[0.15em] text-muted">
          {subtitle}
        </p>
      )}
    </header>
  );
}
