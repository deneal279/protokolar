/** Značka aplikace: podepsaný list papíru. Jediný zdroj pro logo, ikony i náhled na sítích. */
export const MARK = {
  ground: "#0b1f3a",
  sheet: "#ffffff",
  line: "#adc6e6",
  check: "#f26b1d",
} as const;

export function markSvg(c: { ground: string; sheet: string; line: string; check: string } = MARK, opts: { radius?: number; scale?: number } = {}) {
  const { radius = 14, scale = 1 } = opts;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${radius}" fill="${c.ground}"/>` +
    `<g transform="translate(32 32) scale(${scale}) translate(-32 -32)"><path d="M16 14a3 3 0 0 1 3-3h18l9 9v30a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3z" fill="${c.sheet}"/>` +
    `<path d="M37 11v6a3 3 0 0 0 3 3h6z" fill="${c.line}"/><path d="M22 20h9M22 27h17" stroke="${c.line}" stroke-width="3" stroke-linecap="round" fill="none"/>` +
    `<path d="m23 39 7 7 21-22" stroke="${c.ground}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` +
    `<path d="m23 39 7 7 21-22" stroke="${c.check}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g></svg>`
  );
}
