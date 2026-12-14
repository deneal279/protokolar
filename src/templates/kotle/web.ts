import type { TemplateWeb } from "../web-types";

export const web: TemplateWeb = {
  seoTitle: "Kontrola kotle na tuhá paliva – protokol v mobilu",
  seoDescription:
    "Protokol o kontrole technického stavu a provozu kotle na tuhá paliva přímo u zákazníka. AI přečte štítek kotle, podpis prstem, PDF e-mailem.",
  headline: "Protokol o kontrole kotle vyplníte u zákazníka, ne doma u stolu",
  intro:
    "Vyfoťte štítek kotle a AI doplní výrobce, typ, výkon i palivo. Výsledek kontroly a doporučení navrhne z vašich poznámek. Zákazník podepíše a protokol má hned v e-mailu.",
  audience: "Servisní technici s oprávněním výrobce kotlů",
  pains: [
    "Opisujete údaje ze štítku a pak je znovu přepisujete do protokolu.",
    "Zákazníci zapomínají na další kontrolu za 3 roky.",
    "Hledání starého protokolu při další návštěvě.",
  ],
  features: [
    { title: "Údaje ze štítku za pár vteřin", text: "AI přečte výrobce, typ, výrobní číslo, výkon a palivo. Vy jen potvrdíte." },
    { title: "Výsledek a doporučení", text: "Z pár slov napíše AI srozumitelné hodnocení a doporučení pro provozovatele. Vše můžete upravit." },
    { title: "Termín další kontroly", text: "Aplikace sama spočítá další kontrolu a před termínem připomene vám i zákazníkovi." },
    { title: "Historie u zákazníka", text: "Při další návštěvě máte kotel i předchozí protokol na jeden klik." },
  ],
  faq: [
    {
      q: "Jak často musí kontrola probíhat?",
      // [OVĚŘIT] interval dle § 17 odst. 1 písm. h) zákona č. 201/2012 Sb.
      a: "Podle zákona o ochraně ovzduší jednou za 3 roky. Aplikace termín počítá automaticky, interval lze změnit.",
    },
    { q: "Kde se na protokolu objeví moje oprávnění?", a: "Číslo oprávnění vyplníte jednou v nastavení a tiskne se na každý protokol spolu s vaším podpisem." },
    { q: "Co když zákazník není doma?", a: "Protokol lze dokončit i bez podpisu zákazníka a poslat mu ho e-mailem – v protokolu se to vyznačí." },
  ],
};
