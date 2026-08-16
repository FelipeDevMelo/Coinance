import { ImageResponse } from "next/og";

// Ícone do app gerado por código (sem asset binário no repo). "F" branco
// bold sobre o azul de destaque do tema neobrutalism. Glyph centralizado e
// grande, mas dentro da zona segura pra funcionar como maskable no Android.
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
        F
      </div>
    ),
    { width: size, height: size }
  );
}
