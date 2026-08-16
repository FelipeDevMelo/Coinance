import { renderAppIcon } from "@/lib/renderAppIcon";

export const runtime = "edge";

// Ícone 512x512 referenciado pelo manifest (inclui purpose maskable).
export function GET() {
  return renderAppIcon(512);
}
