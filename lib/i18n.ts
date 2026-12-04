// Two-language support (English / Brazilian Portuguese).
// Strings live next to where they are used: tr("Save", "Salvar").
// LanguageProvider remounts the app when the language changes, so plain
// functions are enough — no context or hooks needed.

export type Lang = "en" | "pt";

let lang: Lang = "en";
const listeners = new Set<(l: Lang) => void>();

export const tr = (en: string, pt: string) => (lang === "pt" ? pt : en);
export const getLang = () => lang;
export const locale = () => (lang === "pt" ? "pt-BR" : "en-US");

/** Saved choice, or the browser language on the first visit. */
export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem("lang");
    if (saved === "en" || saved === "pt") return saved;
  } catch {
    /* storage unavailable */
  }
  return navigator.language.toLowerCase().startsWith("pt") ? "pt" : "en";
}

export function applyLang(next: Lang) {
  lang = next;
  document.documentElement.lang = locale();
  listeners.forEach((f) => f(next));
}

export function setLang(next: Lang) {
  try {
    localStorage.setItem("lang", next);
  } catch {
    /* storage unavailable */
  }
  applyLang(next);
}

export function onLangChange(f: (l: Lang) => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}

/** "Jul" for a 0-based month index. */
export function monthShort(index: number): string {
  const s = new Intl.DateTimeFormat(locale(), { month: "short" }).format(new Date(2000, index, 1));
  return s.charAt(0).toUpperCase() + s.slice(1).replace(".", "");
}

/**
 * Reads a typed amount in either convention: "1,234.50" or "1.234,50".
 * A lone separator followed by groups of 3 digits is a thousands separator only
 * when it is the language's thousands separator. Returns NaN when invalid.
 */
export function parseAmount(raw: string): number {
  const s = raw.replace(/R\$|\s/g, "");
  if (!s) return NaN;
  const comma = s.lastIndexOf(",");
  const dot = s.lastIndexOf(".");
  let decimal: "," | "." | null = null;
  if (comma >= 0 && dot >= 0) {
    decimal = comma > dot ? "," : ".";
  } else if (comma >= 0 || dot >= 0) {
    const sep = comma >= 0 ? "," : ".";
    const thousands = lang === "pt" ? "." : ",";
    const grouped = new RegExp(`^\\d{1,3}(\\${sep}\\d{3})+$`).test(s);
    decimal = sep === thousands && grouped ? null : sep;
  }
  const clean = decimal
    ? s.split(decimal === "," ? "." : ",").join("").replace(decimal, ".")
    : s.replace(/[.,]/g, "");
  return /^(\d+(\.\d*)?|\.\d+)$/.test(clean) ? Number(clean) : NaN;
}
