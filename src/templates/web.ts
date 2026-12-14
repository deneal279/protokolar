/** Texty veřejného webu pro všechny obory. Upravujte v src/templates/<slug>/web.ts. */
import type { TemplateSlug } from "./registry";
import type { TemplateWeb } from "./web-types";
import { web as hasicske } from "./hasicske-pristroje/web";
import { web as kotle } from "./kotle/web";
import { web as kominici } from "./kominici/web";
import { web as predavaci } from "./predavaci-protokoly/web";
import { web as prejimky } from "./prejimky-nemovitosti/web";

export const TEMPLATE_WEB: Record<TemplateSlug, TemplateWeb> = {
  "hasicske-pristroje": hasicske,
  kotle,
  kominici,
  "predavaci-protokoly": predavaci,
  "prejimky-nemovitosti": prejimky,
};
export type { TemplateWeb };
