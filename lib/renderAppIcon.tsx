import { ImageResponse } from "next/og";

// App icon generated in code (no binary asset in the repo). A bold white "C"
// on the neobrutalism theme's accent blue. Centered, large glyph, but inside
// the safe zone so it works as a maskable icon on Android.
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
          background: "#2f4fc4",
          color: "#ffffff",
          fontSize: Math.round(size * 0.6),
          fontWeight: 900,
          fontFamily: "sans-serif",
          letterSpacing: "-0.04em",
        }}
      >
        C
      </div>
    ),
    { width: size, height: size }
  );
}
