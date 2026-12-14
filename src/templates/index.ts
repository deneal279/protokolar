import type { TemplateConfig } from "./types";
import type { TemplateSlug } from "./registry";
import hasicskePristroje from "./hasicske-pristroje";
import kotle from "./kotle";
import kominici from "./kominici";
import predavaciProtokoly from "./predavaci-protokoly";
import prejimkyNemovitosti from "./prejimky-nemovitosti";

/** Plné konfigurace šablon (přibývají postupně). */
const CONFIGS: Partial<Record<TemplateSlug, TemplateConfig>> = {
  "hasicske-pristroje": hasicskePristroje,
  kotle,
  kominici,
  "predavaci-protokoly": predavaciProtokoly,
  "prejimky-nemovitosti": prejimkyNemovitosti,
};

export function getTemplate(slug: string): TemplateConfig | null {
  return CONFIGS[slug as TemplateSlug] ?? null;
}

export function availableTemplates() {
  return Object.values(CONFIGS) as TemplateConfig[];
}

export * from "./registry";
export * from "./types";
