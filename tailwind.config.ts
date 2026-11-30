import type { Config } from "tailwindcss";

// Neobrutalism — semantic colors via CSS vars in globals.css.
// Here we expose the tokens and the hard-offset shadows to Tailwind.
const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        plane: "var(--plane)",
        surface: "var(--surface-1)",
        "surface-2": "var(--surface-2)",
        ink: "var(--text-primary)",
        "ink-2": "var(--text-secondary)",
        muted: "var(--text-muted)",
        hairline: "var(--border)",
        "border-strong": "var(--border-strong)",
        accent: "var(--accent)",
        "accent-ink": "var(--accent-ink)",
        good: "var(--good)",
        critical: "var(--critical)",
      },
      boxShadow: {
        brutal: "6px 6px 0 0 var(--shadow)",
        "brutal-sm": "4px 4px 0 0 var(--shadow)",
        "brutal-lg": "8px 8px 0 0 var(--shadow)",
      },
      fontFamily: {
        sans: ["Segoe UI", "system-ui", "-apple-system", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
