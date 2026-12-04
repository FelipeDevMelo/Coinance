import { ImageResponse } from "next/og";
import { BrandMark } from "./brandMark";

// App icon generated in code (no binary asset in the repo). The coin stays
// inside the central safe zone so it also works as a maskable Android icon.
export function renderAppIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#3b5bdb",
        }}
      >
        <BrandMark size={Math.round(size * 0.74)} />
      </div>
    ),
    { width: size, height: size }
  );
}
