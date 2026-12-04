"use client";

import { useEffect, useState } from "react";
import { ACCENTS, applyAccent, savedAccent, type AccentId } from "@/lib/theme";
import { tr } from "@/lib/i18n";

// Row of swatches to choose the accent color (kept in this browser).
export default function AccentPicker({ className = "" }: { className?: string }) {
  const [current, setCurrent] = useState<AccentId>("blue");

  useEffect(() => {
    setCurrent(savedAccent());
  }, []);

  return (
    <div role="group" aria-label={tr("Accent color", "Cor do tema")} className={`flex justify-between gap-1.5 ${className}`}>
      {ACCENTS.map((a) => (
        <button
          key={a.id}
          type="button"
          title={tr(a.en, a.pt)}
          aria-label={tr(a.en, a.pt)}
          aria-pressed={current === a.id}
          onClick={() => {
            applyAccent(a.id);
            localStorage.setItem("accent", a.id);
            setCurrent(a.id);
          }}
          className={`h-7 w-7 border-2 ${current === a.id ? "border-ink shadow-brutal-sm" : "border-hairline"}`}
          style={{ background: a.color }}
        />
      ))}
    </div>
  );
}
