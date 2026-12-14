/** Pomocné funkce pro export dat (CSV pro Excel). Bez závislosti na Next.js. */

export const EXPORT_LIMITS = {
  /** Nejvíc PDF v jednom ZIPu (paměť serveru). Víc = stáhnout po letech. */
  maxPdfs: 400,
} as const;

type Cell = string | number | boolean | null | undefined | object;

function cell(v: Cell): string {
  if (v === null || v === undefined) return "";
  const s = typeof v === "object" ? JSON.stringify(v) : String(v);
  // Ochrana proti „vzorcům“ v Excelu (=, +, -, @ na začátku buňky)
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** CSV se středníky a BOM – český Excel ho otevře rovnou se správnou diakritikou. */
export function toCsv(headers: [key: string, label: string][], rows: Record<string, Cell>[]): string {
  const lines = [headers.map(([, l]) => cell(l)).join(";")];
  for (const r of rows) lines.push(headers.map(([k]) => cell(r[k])).join(";"));
  return "﻿" + lines.join("\r\n") + "\r\n";
}

/** Bezpečný název souboru v ZIPu. */
export function safeName(s: string): string {
  return s.normalize("NFKC").replace(/[\\/:*?"<>|\x00-\x1f]+/g, "-").replace(/\s+/g, " ").trim().slice(0, 80) || "soubor";
}
