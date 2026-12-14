import type { TemplateConfig } from "./types";
import type { TemplateSlug } from "./registry";
import hasicskePristroje from "./hasicske-pristroje";

/** Plné konfigurace šablon (přibývají postupně). */
const CONFIGS: Partial<Record<TemplateSlug, TemplateConfig>> = {
  "hasicske-pristroje": hasicskePristroje,
};

export function getTemplate(slug: string): TemplateConfig | null {
  return CONFIGS[slug as TemplateSlug] ?? null;
}

export function availableTemplates() {
  return Object.values(CONFIGS) as TemplateConfig[];
}

export * from "./registry";
export * from "./types";
