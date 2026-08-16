interface Props {
  label: string;
  value: string;
  hint?: string;
  tone?: "neutral" | "good" | "critical";
}

// Stat tile brutalista — número gritado, hover-pop e quadrado de canto por tom.
export default function KpiCard({ label, value, hint, tone = "neutral" }: Props) {
  const valueColor =
    tone === "good"
      ? "text-good"
      : tone === "critical"
      ? "text-critical"
      : "text-ink";

  const cornerBg =
    tone === "good"
      ? "bg-good"
      : tone === "critical"
      ? "bg-critical"
      : "bg-accent";

  return (
    <div className="nb-card nb-pop relative min-w-0 p-4">
      {/* adorno: quadrado de canto colorido pelo tom */}
      <span
        className={`absolute -right-[2px] -top-[2px] h-4 w-4 border-2 border-border-strong ${cornerBg}`}
      />
      <div className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted">
        {label}
      </div>
      <div
        className={`mt-2 break-words text-2xl font-black leading-tight tracking-tight tnum ${valueColor}`}
      >
        {value}
      </div>
      {/* adorno: barra de acento sob o número */}
      <span className={`mt-2 block h-1.5 w-8 border-2 border-border-strong ${cornerBg}`} />
      {hint && (
        <div className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-ink-2">
          {hint}
        </div>
      )}
    </div>
  );
}
