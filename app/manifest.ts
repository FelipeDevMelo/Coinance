import type { MetadataRoute } from "next";

// Web App Manifest — enables "Add to Home Screen" with its own icon and
// full-screen (standalone) launch. Next serves this at /manifest.webmanifest.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Coinance",
    short_name: "Coinance",
    description: "Self-hosted personal finance: Open Finance sync, budgets, goals and cash-flow forecast",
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
