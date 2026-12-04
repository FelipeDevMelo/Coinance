"use client";

import { Fragment, useEffect, useState } from "react";
import { applyLang, detectLang, onLangChange, type Lang } from "@/lib/i18n";

// Renders only once the language is known (avoids a flash of the wrong one) and
// remounts everything when it changes.
export default function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setState] = useState<Lang | null>(null);

  useEffect(() => {
    const off = onLangChange(setState);
    applyLang(detectLang());
    return off;
  }, []);

  if (!lang) return null;
  return <Fragment key={lang}>{children}</Fragment>;
}
