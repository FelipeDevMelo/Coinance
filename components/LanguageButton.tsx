"use client";

import { getLang, setLang } from "@/lib/i18n";

// Shows the language you would switch to.
export default function LanguageButton({ className }: { className: string }) {
  const pt = getLang() === "pt";
  return (
    <button type="button" onClick={() => setLang(pt ? "en" : "pt")} className={className}>
      {pt ? "English" : "Português"}
    </button>
  );
}
