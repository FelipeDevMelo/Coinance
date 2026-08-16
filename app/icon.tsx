import { renderAppIcon } from "@/lib/renderAppIcon";

export const runtime = "edge";

// Favicon (aba do navegador).
export const size = { width: 48, height: 48 };
export const contentType = "image/png";

export default function Icon() {
  return renderAppIcon(48);
}
