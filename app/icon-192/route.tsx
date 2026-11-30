import { renderAppIcon } from "@/lib/renderAppIcon";

// Edge runtime: next/og loads the bundled font (avoids a file URL error
// in the Node prerender, which breaks on Windows).
export const runtime = "edge";

// 192x192 icon referenced by the manifest.
export function GET() {
  return renderAppIcon(192);
}
