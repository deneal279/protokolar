import type { TemplateWeb } from "../web-types";

export const web: TemplateWeb = {
  seoTitle: "Zpráva o kontrole spalinové cesty – kominík v mobilu",
  seoDescription:
    "Zpráva o provedení čištění a kontroly spalinové cesty hotová u zákazníka. Odborný popis navrhne AI, podpis prstem, PDF e-mailem. 14 dní zdarma.",
  headline: "Zprávu o kontrole spalinové cesty předáte hned na místě",
  intro:
    "Zadáte spotřebič a spalinovou cestu, nafotíte a napíšete pár poznámek. AI z nich udělá odborný popis zjištění. Zákazník podepíše na mobilu a zprávu má v e-mailu.",
  audience: "Kominíci a kominické firmy",
  pains: [
    "Ručně psané zprávy jsou nečitelné a těžko se dohledávají.",
    "Opakované vypisování stejných údajů u každého zákazníka.",
    "Zákazníci zapomínají na každoroční kontrolu.",
  ],
  features: [
    { title: "Podle vzoru zprávy", text: "Šablona sleduje strukturu zprávy o kontrole spalinové cesty, nic důležitého nevynecháte." },
    { title: "Odborný popis z poznámek", text: "Napíšete nebo nadiktujete pár slov, AI z nich udělá srozumitelný odborný text." },
    { title: "Fotky závad v příloze", text: "Fotky z kontroly se vloží přímo do PDF zprávy." },
    { title: "Připomínka za rok", text: "Zákazník dostane včas e-mail, že se blíží další kontrola – a zavolá vám." },
  ],
  faq: [
    {
      q: "Odpovídá zpráva vyhlášce?",
      // [OVĚŘIT] vzor zprávy dle vyhlášky č. 34/2016 Sb.
      a: "Šablona vychází ze vzoru zprávy podle vyhlášky o čištění, kontrole a revizi spalinové cesty. Obsah vždy kontrolujete a podepisujete vy.",
    },
    { q: "Zvládnu víc spotřebičů v jednom domě?", a: "Ano, ke každému objektu můžete evidovat více spotřebičů a spalinových cest." },
    { q: "Funguje to bez internetu na půdě?", a: "Rozepsaný protokol se průběžně ukládá. Pro AI a odeslání je potřeba připojení." },
  ],
};
