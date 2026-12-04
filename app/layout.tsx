import type { Metadata, Viewport } from "next";
import "./globals.css";
import AuthGate from "@/components/AuthGate";
import LanguageProvider from "@/components/LanguageProvider";

export const metadata: Metadata = {
  title: "Coinance",
  // The app has its own language switch; browser auto-translate mangles names.
  other: { google: "notranslate" },
  description: "Self-hosted personal finance: Open Finance sync, budgets, goals and cash-flow forecast",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Coinance",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" translate="no">
      <body>
        <LanguageProvider>
          <AuthGate>{children}</AuthGate>
        </LanguageProvider>
      </body>
    </html>
  );
}
