// Tema (dark é o default; `.light` é a variante). Centraliza a troca da classe
// e a cor da barra de status (meta theme-color) — assim o chrome do navegador/
// PWA acompanha o tema em vez de ficar sempre escuro.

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

// Lê a preferência salva, aplica e devolve se está no claro.
export function initTheme(): boolean {
  const light = localStorage.getItem("theme") === "light";
  applyTheme(light);
  return light;
}
