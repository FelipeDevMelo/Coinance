import { renderAppIcon } from "@/lib/renderAppIcon";

export const runtime = "edge";

// Apple touch icon (iOS — "Add to Home Screen").
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return renderAppIcon(180);
}
