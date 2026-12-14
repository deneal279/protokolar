/** Barvy, ze kterých si firma vybírá barvu protokolu (Nastavení → Vzhled PDF). */
export const PDF_COLORS = [
  { value: "#12305a", label: "Tmavě modrá" },
  { value: "#1f4f8f", label: "Modrá" },
  { value: "#0f766e", label: "Tyrkysová" },
  { value: "#166534", label: "Zelená" },
  { value: "#b91c1c", label: "Červená" },
  { value: "#c2410c", label: "Oranžová" },
  { value: "#6d28d9", label: "Fialová" },
  { value: "#334155", label: "Šedá" },
] as const;
export const DEFAULT_PDF_COLOR = PDF_COLORS[0].value;
