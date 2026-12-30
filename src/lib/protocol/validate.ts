import type { TemplateConfig } from "@/templates/types";
import type { FieldMeta, ProtocolItem } from "./types";
import { itemLabel } from "./summary";

export interface Problem {
  step: "items" | "review" | "sign";
  message: string;
  itemId?: string;
  field?: string;
}

const empty = (v: unknown) => v === null || v === undefined || (typeof v === "string" && v.trim() === "");

/** Co ještě chybí, aby šlo protokol podepsat. Stejná pravidla v prohlížeči i na serveru. */
export function validateProtocol(
  tpl: TemplateConfig,
  p: { data: Record<string, unknown>; ai_meta: Record<string, FieldMeta>; inspection_date: string; next_due_date: string | null },
  items: Pick<ProtocolItem, "id" | "position" | "result" | "data" | "ai_meta" | "defects">[],
): Problem[] {
  const problems: Problem[] = [];

  if (tpl.equipment) {
    if (!items.length) problems.push({ step: "items", message: `${tpl.equipment.texts.add}: seznam je zatím prázdný.` });
    items.forEach((it, idx) => {
      const n = itemLabel(tpl, it.data, idx);
      if (!it.result) problems.push({ step: "items", itemId: it.id, message: `${n}: chybí výsledek kontroly.` });
      if (it.result === "missing") return; // nenalezený přístroj nemusí mít vyplněné údaje
      for (const f of tpl.equipment!.fields) {
        if (f.required && empty(it.data?.[f.key]))
          problems.push({ step: "items", itemId: it.id, field: f.key, message: `${n}: vyplňte „${f.label}“.` });
        const m = it.ai_meta?.[f.key];
        if (m && m.confidence === "low" && !m.confirmed && !empty(it.data?.[f.key]))
          problems.push({ step: "items", itemId: it.id, field: f.key, message: `${n}: potvrďte „${f.label}“ (žluté pole).` });
      }
      if (it.result === "defect" && !(it.defects?.length))
        problems.push({ step: "items", itemId: it.id, message: `${n}: popište závadu.` });
    });
  }

  for (const s of tpl.sections)
    for (const f of s.fields) {
      if (f.required && empty(p.data?.[f.key]))
        problems.push({ step: "review", field: f.key, message: `Vyplňte „${f.label}“.` });
      const m = p.ai_meta?.[f.key];
      if (m && m.confidence === "low" && !m.confirmed)
        problems.push({ step: "review", field: f.key, message: `Potvrďte „${f.label}“ (žluté pole).` });
    }
  if (!p.inspection_date) problems.push({ step: "review", field: "inspection_date", message: `Vyplňte „${tpl.dateLabel}“.` });
  if (tpl.nextDue.months && !p.next_due_date)
    problems.push({ step: "review", field: "next_due_date", message: "Vyplňte termín příští kontroly." });

  return problems;
}
