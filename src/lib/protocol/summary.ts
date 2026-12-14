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
  return parts.length ? parts.join(" · ") : `Nový ${tpl.equipment?.singular ?? "záznam"}`;
}

/** Označení položky v textech: „Přístroj č. 4“, „Kuchyně“… */
export function itemLabel(tpl: TemplateConfig, data: Record<string, unknown> | null | undefined, index: number) {
  const d = data ?? {};
  const n = String(d.inventarni_cislo || index + 1);
  const out = (tpl.equipment?.texts.item ?? "Položka č. {n}").replace(/\{(\w+)\}/g, (_, k: string) =>
    k === "n" ? n : String(d[k] ?? ""),
  ).trim();
  return out || `${tpl.equipment?.singular ?? "Položka"} ${n}`;
}

/** „5× V pořádku, 1× Závada“ */
export function resultsSummary(tpl: TemplateConfig, items: ItemLike[]) {
  const c = countResults(items);
  return (tpl.equipment?.results ?? [])
    .filter((r) => c[r.value])
    .map((r) => `${c[r.value]}× ${r.label.toLowerCase()}`)
    .join(", ");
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
    const params = (tpl.equipment?.fields ?? [])
      .filter((f) => f.key !== "inventarni_cislo" && f.key !== "umisteni" && d[f.key] !== undefined && d[f.key] !== null && d[f.key] !== "")
      .map((f) => `${f.label}: ${d[f.key]}${f.unit ? ` ${f.unit}` : ""}`)
      .join("; ");
    return `${itemLabel(tpl, d, i.position)}${d.umisteni ? `, umístění: ${d.umisteni}` : ""}${params ? ` (${params})` : ""} → ${resLabel(i.result)}${def}${i.note ? `; poznámka: ${i.note}` : ""}`;
  });
  return [
    `Celkem: ${c.total}. ${resultsSummary(tpl, items)}.`,
    ...lines,
  ].join("\n");
}

/** Automatický závěr bez AI (předvyplnění). */
export function defaultConclusion(tpl: TemplateConfig, items: ItemLike[]) {
  const c = countResults(items);
  if (!c.total) return "";
  const bad = items.filter((i) => i.result && i.result !== "ok");
  const t = tpl.equipment?.conclusion;
  if (!t) return "";
  const list = bad.map((i) => itemLabel(tpl, i.data as Record<string, unknown>, i.position)).join(", ");
  const fill = (s: string) =>
    s.replace("{total}", String(c.total)).replace("{ok}", String(c.ok)).replace("{bad}", String(bad.length)).replace("{list}", list);
  return fill(bad.length ? t.withDefects : t.allOk);
}
