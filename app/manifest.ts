import type { MetadataRoute } from "next";

// Web App Manifest — habilita "Adicionar à tela inicial" com ícone próprio
// e abertura em tela cheia (standalone). Next serve isto em /manifest.webmanifest.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Finanças — MVP",
    short_name: "Finanças",
    description: "Controle financeiro pessoal com projeção de despesas fixas",
    start_url: "/",
    display: "standalone",
    background_color: "#0a0a0b",
    theme_color: "#0a0a0b",
    icons: [
      { src: "/icon-192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icon-512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
