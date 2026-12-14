import type { TemplateWeb } from "../web-types";

export const web: TemplateWeb = {
  seoTitle: "Předávací protokol bytu v mobilu – s fotkami",
  seoDescription:
    "Předávací protokol nemovitosti po místnostech, se stavem měřidel, klíči a fotkami. Obě strany podepíšou prstem, PDF hned e-mailem.",
  headline: "Předávací protokol bytu s fotkami, měřidly a podpisy – za 15 minut",
  intro:
    "Projdete byt místnost po místnosti, nafotíte stav, zapíšete měřidla a klíče. AI z poznámek sepíše přehledný popis. Pronajímatel i nájemník podepíšou na mobilu.",
  audience: "Realitní makléři, správci nemovitostí a pronajímatelé",
  pains: [
    "Spory o kauci, když chybí fotky a přesný popis stavu.",
    "Papírový protokol se ztratí nebo je nečitelný.",
    "Opisování stavu měřidel do e-mailu.",
  ],
  features: [
    { title: "Po místnostech", text: "Předpřipravené místnosti, ke každé stav, poznámka a fotky. Přidáte, co potřebujete." },
    { title: "Měřidla a klíče", text: "Stav elektřiny, vody, plynu i počet předaných klíčů na jednom místě." },
    { title: "Fotky jako důkaz", text: "Fotky se vloží do PDF s popisem – při vracení kauce není o čem se dohadovat." },
    { title: "Podpis obou stran", text: "Předávající i přebírající podepíšou prstem, oba dostanou PDF e-mailem." },
  ],
  faq: [
    { q: "Je protokol s podpisem prstem platný?", a: "Jde o prostý elektronický podpis, který pro předávací protokol běžně stačí. Pro jistotu si můžete PDF i vytisknout." }, // [OVĚŘIT]
    { q: "Můžu použít protokol i při vrácení bytu?", a: "Ano, stačí zvolit druh předání (začátek nebo konec nájmu). Minulý protokol můžete zkopírovat a jen upravit, co se změnilo." },
    { q: "Hodí se to i pro komerční prostory?", a: "Ano, místnosti si pojmenujete libovolně." },
  ],
};
