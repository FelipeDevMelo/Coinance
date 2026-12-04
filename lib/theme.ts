// Theme (dark is the default; `.light` is the variant). Centralizes the class
// switch and the status bar color (meta theme-color) — so the browser/PWA
// chrome follows the theme instead of always staying dark.

const PLANE_DARK = "#0a0a0b";
const PLANE_LIGHT = "#f2efe6";

export function applyTheme(light: boolean) {
  document.documentElement.classList.toggle("light", light);

  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.setAttribute("content", light ? PLANE_LIGHT : PLANE_DARK);
}

// Accent colors. All dark enough for white text and bright enough on the dark theme.
export const ACCENTS = [
  { id: "blue", color: "#3b5bdb", en: "Blue", pt: "Azul" },
  { id: "violet", color: "#7c4dff", en: "Violet", pt: "Roxo" },
  { id: "green", color: "#12855a", en: "Green", pt: "Verde" },
  { id: "orange", color: "#c2570c", en: "Orange", pt: "Laranja" },
  { id: "pink", color: "#cf2f7a", en: "Pink", pt: "Rosa" },
  { id: "red", color: "#d63a3a", en: "Red", pt: "Vermelho" },
] as const;

export type AccentId = (typeof ACCENTS)[number]["id"];

export function savedAccent(): AccentId {
  const saved = localStorage.getItem("accent");
  return ACCENTS.find((a) => a.id === saved)?.id ?? "blue";
}

// Blue is the stylesheet default (with its own light variant) → no override.
export function applyAccent(id: AccentId) {
  const { style } = document.documentElement;
  const accent = ACCENTS.find((a) => a.id === id);
  if (!accent || id === "blue") style.removeProperty("--accent");
  else style.setProperty("--accent", accent.color);
}

// Reads the saved preference, applies it and returns whether it is light.
export function initTheme(): boolean {
  const light = localStorage.getItem("theme") === "light";
  applyTheme(light);
  applyAccent(savedAccent());
  return light;
}
