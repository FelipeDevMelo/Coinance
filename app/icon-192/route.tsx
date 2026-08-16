import { renderAppIcon } from "@/lib/renderAppIcon";

// Runtime edge: o next/og carrega a fonte embutida (evita erro de file URL
// no prerender Node, que quebra no Windows).
export const runtime = "edge";

// Ícone 192x192 referenciado pelo manifest.
export function GET() {
  return renderAppIcon(192);
}
