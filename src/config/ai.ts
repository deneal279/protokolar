/**
 * Nastavení AI. Model lze změnit proměnnou AI_MODEL (např. claude-sonnet-5-5 pro nižší cenu).
 */
export const AI = {
  model: process.env.AI_MODEL || "claude-opus-5-5",
  /** Max. délka obrázku (px) posílaného AI – menší = levnější. */
  maxImageSide: 1600,
  /** Max. počet fotek v jednom dotazu. */
  maxImages: 6,
  timeoutMs: 90_000,
  /** Pojistka proti zneužití / zacyklení: max. počet AI dotazů (běžný protokol = 1–5 dotazů). */
  limits: { perUserHour: 60, perOrgDay: 600 },
  /** Ceny v USD za 1M tokenů (pro výpočet nákladů v tabulce ai_usage). */
  pricing: {
    "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
    "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
    "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
  } as Record<string, { input: number; output: number; cacheRead: number; cacheWrite: number }>,
} as const;
