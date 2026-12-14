import type { TemplateConfig } from "@/templates/types";
import type { ItemResult } from "./types";

type ItemLike = {
  position: number;
  result: string | null;
  data: unknown;
  defects: unknown;
  note?: string | null;
};

export function countResults(items: ItemLike[]) {
  const c: Record<ItemResult | "pending", number> = { ok: 0, defect: 0, retired: 0, missing: 0, pending: 0 };
  for (const i of items) c[(i.result as ItemResult) ?? "pending"] = (c[(i.result as ItemResult) ?? "pending"] ?? 0) + 1;
  return { ...c, total: items.length };
}

/** Krátký popis zařízení, např. „P6Če, práškový 6 kg“. */
export function equipmentTitle(tpl: TemplateConfig, data: Record<string, unknown>) {
  const keys = tpl.equipment?.titleFields ?? [];
  const parts = keys.map((k) => data?.[k]).filter((v) => v !== null && v !== undefined && v !== "");
  return parts.length ? parts.join(" · ") : "Nový přístroj";
}

/** Textový souhrn výsledků pro AI a pro automatický závěr. */
export function summarizeItems(tpl: TemplateConfig, items: ItemLike[]) {
  const c = countResults(items);
  const resLabel = (r: string | null) => tpl.equipment?.results.find((x) => x.value === r)?.label ?? "nezkontrolováno";
  const lines = items.map((i) => {
    const d = (i.data ?? {}) as Record<string, unknown>;
    const defects = (Array.isArray(i.defects) ? i.defects : []) as { description?: string; label?: string; measure?: string }[];
    const def = defects.length
      ? ` – závady: ${defects.map((x) => `${x.description || x.label}${x.measure ? ` (opatření: ${x.measure})` : ""}`).join("; ")}`
      : "";
    return `${d.inventarni_cislo || i.position + 1}. ${equipmentTitle(tpl, d)}, umístění: ${d.umisteni || "neuvedeno"} → ${resLabel(i.result)}${def}${i.note ? `; poznámka: ${i.note}` : ""}`;
  });
  return [
    `Celkem: ${c.total}, v pořádku: ${c.ok}, se závadou: ${c.defect}, vyřazeno: ${c.retired}, nenalezeno: ${c.missing}.`,
    ...lines,
  ].join("\n");
}

/** Automatický závěr bez AI (předvyplnění). */
export function defaultConclusion(tpl: TemplateConfig, items: ItemLike[]) {
  const c = countResults(items);
  if (!c.total) return "";
  const bad = items.filter((i) => i.result && i.result !== "ok");
  if (!bad.length) return `Všechny kontrolované ${tpl.equipment?.plural ?? "zařízení"} (${c.ok} ks) jsou provozuschopné.`;
  const list = bad
    .map((i) => {
      const d = (i.data ?? {}) as Record<string, unknown>;
      return `č. ${d.inventarni_cislo || i.position + 1}${d.umisteni ? ` (${d.umisteni})` : ""}`;
    })
    .join(", ");
  return `Provozuschopných: ${c.ok} ks. Neprovozuschopné nebo chybějící: ${bad.length} ks – ${list}.`;
}
