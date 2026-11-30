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

// Reads the saved preference, applies it and returns whether it is light.
export function initTheme(): boolean {
  const light = localStorage.getItem("theme") === "light";
  applyTheme(light);
  return light;
}
