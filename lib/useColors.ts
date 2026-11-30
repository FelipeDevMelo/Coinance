"use client";

import { useEffect, useState } from "react";

// Recharts needs real hex values (var() doesn't resolve in an SVG `fill` attribute).
// This hook reads the palette's CSS vars and re-reads them when the theme changes.
const VARS = [
  "--series-1", "--series-2", "--series-3", "--series-4",
  "--series-5", "--series-6", "--series-7", "--series-8",
  "--good", "--critical", "--text-secondary", "--text-muted",
  "--gridline", "--surface-1",
] as const;

type Colors = Record<(typeof VARS)[number], string>;

// Seeded with the dark values (default theme) to avoid a first paint without color.
const SEED: Colors = {
  "--series-1": "#4f83ff", "--series-2": "#ff8a4c", "--series-3": "#33d6a6",
  "--series-4": "#ffd24c", "--series-5": "#ff79b0", "--series-6": "#7c5cff",
  "--series-7": "#4fd0ff", "--series-8": "#ff5c5c", "--good": "#33d67f",
  "--critical": "#ff5c5c", "--text-secondary": "#9db0cf", "--text-muted": "#63738f",
  "--gridline": "#26303f", "--surface-1": "#161d29",
};

export function useColors(): Colors {
  const [colors, setColors] = useState<Colors>(SEED);

  useEffect(() => {
    const read = () => {
      const s = getComputedStyle(document.documentElement);
      const out = { ...SEED };
      for (const v of VARS) {
        const val = s.getPropertyValue(v).trim();
        if (val) out[v] = val;
      }
      setColors(out);
    };
    read();
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  return colors;
}
