/**
 * Seznam oborů (šablon). Podrobná konfigurace každé šablony (pole, AI pokyny,
 * vzhled PDF, texty webu) je ve složce src/templates/<slug>/.
 */
export const TEMPLATE_SLUGS = [
  "hasicske-pristroje",
  "kotle",
  "kominici",
  "predavaci-protokoly",
  "prejimky-nemovitosti",
] as const;
export type TemplateSlug = (typeof TEMPLATE_SLUGS)[number];

export interface TemplateMeta {
  slug: TemplateSlug;
  /** Krátký název oboru (dlaždice, menu). */
  name: string;
  /** Název dokumentu (hlavička PDF). */
  documentTitle: string;
  /** Jedna věta pro dlaždici. */
  short: string;
  /** Název ikony z lucide-react. */
  icon: "FireExtinguisher" | "Flame" | "Factory" | "KeyRound" | "SearchCheck";
  /** Výchozí interval další kontroly v měsících (null = neopakuje se). */
  defaultIntervalMonths: number | null;
  /** Pořadí podle priority. */
  order: number;
  /** Je šablona už v aplikaci hotová? */
  available: boolean;
}

export const TEMPLATES: Record<TemplateSlug, TemplateMeta> = {
  "hasicske-pristroje": {
    slug: "hasicske-pristroje",
    name: "Hasicí přístroje",
    documentTitle: "Doklad o kontrole provozuschopnosti hasicích přístrojů",
    short: "Kontrola desítek přístrojů jako rychlý checklist, AI čte štítky.",
    icon: "FireExtinguisher",
    defaultIntervalMonths: 12,
    order: 1,
    available: false,
  },
  kotle: {
    slug: "kotle",
    name: "Kotle na tuhá paliva",
    documentTitle: "Protokol o kontrole technického stavu a provozu kotle",
    short: "Povinná kontrola každé 3 roky, údaje přečte AI ze štítku kotle.",
    icon: "Flame",
    defaultIntervalMonths: 36,
    order: 2,
    available: false,
  },
  kominici: {
    slug: "kominici",
    name: "Kominíci",
    documentTitle: "Zpráva o provedení čištění a kontroly spalinové cesty",
    short: "Zpráva podle vzoru vyhlášky, odborný popis navrhne AI.",
    icon: "Factory",
    defaultIntervalMonths: 12,
    order: 3,
    available: false,
  },
  "predavaci-protokoly": {
    slug: "predavaci-protokoly",
    name: "Předávací protokoly",
    documentTitle: "Předávací protokol nemovitosti",
    short: "Stav bytu po místnostech, měřidla, klíče. Chrání kauci.",
    icon: "KeyRound",
    defaultIntervalMonths: null,
    order: 4,
    available: false,
  },
  "prejimky-nemovitosti": {
    slug: "prejimky-nemovitosti",
    name: "Přejímky nemovitostí",
    documentTitle: "Zpráva z přejímky nemovitosti",
    short: "Profesionální zpráva o vadách s fotkami a reklamačním seznamem.",
    icon: "SearchCheck",
    defaultIntervalMonths: null,
    order: 5,
    available: false,
  },
};

export const templateList = () => Object.values(TEMPLATES).sort((a, b) => a.order - b.order);
