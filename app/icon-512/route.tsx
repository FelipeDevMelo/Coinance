import { renderAppIcon } from "@/lib/renderAppIcon";

export const runtime = "edge";

// 512x512 icon referenced by the manifest (includes the maskable purpose).
export function GET() {
  return renderAppIcon(512);
}
