import { z } from "zod";
import type { FieldDef } from "@/templates/types";

/** Výsledek AI k jednomu poli. */
export const aiFieldSchema = z.object({
  value: z.string().nullable(),
  confidence: z.enum(["high", "low"]),
  source: z.string().nullable(),
});
export type AiField = z.infer<typeof aiFieldSchema>;

/** Schéma výstupu AI pro sadu polí šablony. */
export function fieldsSchema(fields: FieldDef[]) {
  const shape: Record<string, typeof aiFieldSchema> = {};
  for (const f of fields) if (f.aiFillable !== false) shape[f.key] = aiFieldSchema;
  return z.object(shape);
}

/** Popis polí pro AI (co kam patří, povolené hodnoty). */
export function describeFields(fields: FieldDef[]) {
  return fields
    .filter((f) => f.aiFillable !== false)
    .map((f) => {
      let line = `- ${f.key}: ${f.label}`;
      if (f.unit) line += ` [${f.unit}]`;
      if (f.options) line += ` – povolené hodnoty: ${f.options.map((o) => `"${o.value}"`).join(", ")}`;
      if (f.type === "date") line += " – formát RRRR-MM-DD";
      if (f.type === "number") line += " – jen číslo";
      if (f.type === "checkbox") line += ' – "ano" nebo "ne"';
      if (f.ai) line += ` – ${f.ai}`;
      return line;
    })
    .join("\n");
}

/** Převod hodnoty z AI na hodnotu pole (číslo, volba…). Neplatné hodnoty zahodí. */
export function coerceAiValue(f: FieldDef, raw: string | null): string | number | boolean | null {
  if (raw == null || raw.trim() === "") return null;
  const v = raw.trim();
  switch (f.type) {
    case "number": {
      const n = Number(v.replace(",", ".").replace(/[^\d.-]/g, ""));
      return Number.isFinite(n) ? n : null;
    }
    case "select":
      return f.options?.find((o) => o.value.toLowerCase() === v.toLowerCase())?.value ?? null;
    case "date":
      return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
    case "checkbox":
      return /^(ano|true|yes)$/i.test(v);
    default:
      return v;
  }
}
