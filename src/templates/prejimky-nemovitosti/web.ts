import type { TemplateWeb } from "../web-types";

export const web: TemplateWeb = {
  seoTitle: "Přejímka nemovitosti – zpráva o vadách s fotkami",
  seoDescription:
    "Profesionální zpráva z přejímky novostavby nebo bytu. Vady s fotkami po místnostech, doporučení a seznam pro reklamaci. PDF ihned klientovi.",
  headline: "Zpráva z přejímky, kterou klient může rovnou poslat developerovi",
  intro:
    "Procházíte nemovitost, fotíte vady a napíšete pár slov. AI z toho udělá přehledný popis vady i doporučení. Na konci vznikne zpráva se seznamem vad pro reklamaci.",
  audience: "Stavební technici a inspektoři, kteří dělají přejímky pro klienty",
  pains: [
    "Hodiny skládání fotek a popisů do Wordu po každé přejímce.",
    "Nejednotná podoba zpráv u různých kolegů.",
    "Klient potřebuje seznam vad hned, ne za týden.",
  ],
  features: [
    { title: "Vady po místnostech", text: "Ke každé vadě fotka, závažnost a popis. AI ho z pár slov sepíše odborně a srozumitelně." },
    { title: "Seznam pro reklamaci", text: "Na konci zprávy je přehledný seznam vad, který klient pošle developerovi." },
    { title: "Doporučení", text: "AI navrhne závěr a doporučení – převzít, převzít s výhradami, nepřevzít. Rozhodujete vy." },
    { title: "Jednotný vzhled", text: "Všechny zprávy vypadají profesionálně, s vaším logem a podpisem." },
  ],
  faq: [
    { q: "Kolik fotek zvládne jedna zpráva?", a: "Desítky. Fotky se při nahrávání zmenší, aby PDF zůstalo rozumně velké pro e-mail." },
    { q: "Odpovídá za popis vad AI?", a: "Ne. AI jen navrhuje text, vše kontrolujete a podepisujete vy." },
    { q: "Hodí se i pro kontrolu starší nemovitosti před koupí?", a: "Ano, šablonu použijete pro jakoukoli prohlídku stavu nemovitosti." },
  ],
};
