// Coinance mark: a gold coin with a hard offset shadow and a "C" holding three
// rising bars. Plain SVG so it works both in the UI and in next/og.
export function BrandMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="54" cy="54" r="42" fill="#0a0a0b" />
      <circle cx="47" cy="47" r="42" fill="#ffd24c" stroke="#0a0a0b" strokeWidth="5" />
      <path
        d="M68 31 A26 26 0 1 0 68 63"
        fill="none"
        stroke="#0a0a0b"
        strokeWidth="10"
        strokeLinecap="square"
      />
      <rect x="33" y="50" width="7" height="11" fill="#0a0a0b" />
      <rect x="43" y="43" width="7" height="18" fill="#0a0a0b" />
      <rect x="53" y="37" width="7" height="24" fill="#0a0a0b" />
    </svg>
  );
}
