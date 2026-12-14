/**
 * Ukázková (fiktivní) data pro všechny obory – ukázková PDF a náhledy.
 */
import type { ProtocolItem } from "@/lib/protocol/types";
import type { TemplateSlug } from "@/templates/registry";
import { DEMO_EXTINGUISHERS } from "./data";

type Sample = {
  site: { name: string; street: string; city: string; zip: string };
  client: { name: string; contact_person?: string };
  data: Record<string, unknown>;
  items: Omit<ProtocolItem, "id" | "equipment_id" | "ai_meta">[];
  nextDue: string | null;
};

const item = (i: number, data: Record<string, unknown>, result: ProtocolItem["result"], defects: ProtocolItem["defects"] = [], note: string | null = null) => ({
  position: i,
  data: { inventarni_cislo: String(i + 1), ...data },
  result,
  defects,
  note,
});

export const SAMPLES: Record<TemplateSlug, Sample> = {
  "hasicske-pristroje": {
    site: { name: "Provozovna Kuřim", street: "Mlýnská 5", city: "Kuřim", zip: "664 34" },
    client: { name: "Pekárna U Mlýna s.r.o. (ukázka)", contact_person: "Jana Ukázková" },
    data: {
      zaver: "Provozuschopných: 5 ks. Neprovozuschopné: 1 ks – č. 4 (Sklad, u vrat).",
      doporuceni: "U přístroje č. 4 provést opravu a znovu naplnit, případně nahradit novým přístrojem P6 (34A 233B C).",
    },
    items: DEMO_EXTINGUISHERS.map((d, i) =>
      item(i, d, i === 3 ? "defect" : "ok", i === 3
        ? [{ code: "tlak", label: "Nízký tlak (manometr mimo zelené pole)", description: "Ručička manometru je v červeném poli, přístroj není natlakován na provozní tlak.", measure: "Přístroj opravit a znovu naplnit.", deadline: "2026-12-31" }]
        : []),
    ),
    nextDue: "2027-12-10",
  },
  kotle: {
    site: { name: "Rodinný dům Ukázková", street: "Polní 12", city: "Rosice", zip: "665 01" },
    client: { name: "Petr Ukázka (ukázka)" },
    data: {
      palivo_pouzivane: "hnědé uhlí ořech 2, dřevo",
      palivo_souladne: "ano",
      akumulacni_nadrz: "ne",
      napojeni_ut: "ano",
      doklad_kominik: "ano",
      vysledek: "vyhovuje_vyhrady",
      zaver: "Kotel je v dobrém technickém stavu, provozován s palivem předepsaným výrobcem. Těsnicí šňůra plnicích dvířek je opotřebená.",
      doporuceni: "Vyměnit těsnicí šňůru plnicích dvířek do 3 měsíců.",
    },
    items: [
      item(0, { umisteni: "Kotelna v 1. PP", vyrobce: "Kotlárna Ukázka", typ: "UK 25 Eko", vyrobni_cislo: "UK-2019-0412", rok_vyroby: 2019, vykon: 25, trida: "5", dodavka_paliva: "rucni", palivo_vyrobce: "hnědé uhlí ořech 2, dřevo" }, "defect", [
        { code: "tesnost", label: "Netěsnost dvířek / těsnicích šňůr", description: "Těsnicí šňůra plnicích dvířek je opotřebená, dvířka v horní části netěsní.", measure: "Vyměnit těsnicí šňůru a seřídit dvířka.", deadline: "2027-03-15" },
      ]),
    ],
    nextDue: "2029-12-10",
  },
  kominici: {
    site: { name: "Rodinný dům", street: "Lesní 3", city: "Tišnov", zip: "666 01" },
    client: { name: "Marie Ukázková (ukázka)" },
    data: {
      provoz: "ano_podminky",
      revize_nutna: "ne",
      zaver: "Spalinová cesta kotle je bez závad. U krbových kamen jsou v kouřovodu usazeniny dehtu.",
      doporuceni: "Kouřovod krbových kamen vyměnit do 30 dnů, spalovat jen suché dřevo.",
    },
    items: [
      item(0, { oznaceni: "K1", umisteni: "Kotelna", druh_cesty: "vložkovaný", prurez: "Ø 160 mm", spotrebic_druh: "kotel", spotrebic_vyrobce: "Ukázka UK 25", palivo: "pevné", vykon: 25, provedeno: "kontrola a čištění" }, "ok"),
      item(1, { oznaceni: "K2", umisteni: "Obývací pokoj", druh_cesty: "systémový", prurez: "Ø 150 mm", spotrebic_druh: "krbová kamna", palivo: "pevné", vykon: 8, provedeno: "kontrola a čištění" }, "defect", [
        { code: "kourovod", label: "Netěsný / zkorodovaný kouřovod", description: "Kouřovod u napojení do komína je zkorodovaný a netěsní.", measure: "Vyměnit kouřovod.", deadline: "2027-01-15" },
      ]),
    ],
    nextDue: "2027-12-10",
  },
  "predavaci-protokoly": {
    site: { name: "Byt 2+kk, č. 12", street: "Nová 45", city: "Brno", zip: "602 00" },
    client: { name: "Tomáš Ukázka (ukázka)" },
    data: {
      typ: "najem_konec",
      smlouva: "2024-01-15",
      prebirajici_jmeno: "Tomáš Ukázka, +420 700 000 000",
      elektrina_cislo: "123456", elektrina_stav: "15 230",
      voda_studena_cislo: "SV-889", voda_studena_stav: "112,4",
      voda_tepla_cislo: "TV-890", voda_tepla_stav: "58,1",
      klice: "2× vchod, 2× byt, 1× schránka, 1× sklep",
      zaver: "Byt předán uklizený, ve stavu odpovídajícím běžnému opotřebení. V kuchyni poškozená pracovní deska.",
      dohoda: "Oprava pracovní desky bude uhrazena z kauce (odhad 3 000 Kč).",
    },
    items: [
      item(0, { umisteni: "Předsíň", vybaveni: "botník, věšák", stav_popis: "bez poškození" }, "ok"),
      item(1, { umisteni: "Kuchyně", vybaveni: "linka, sporák, lednice, myčka", stav_popis: "spotřebiče funkční" }, "defect", [
        { code: "nabytek", label: "Poškozený nábytek / linka", description: "Pracovní deska u dřezu je nabobtnalá na délce cca 20 cm.", measure: "Opravit nebo vyměnit pracovní desku.", deadline: null },
      ]),
      item(2, { umisteni: "Obývací pokoj", vybaveni: "rozkládací gauč, TV stolek", stav_popis: "bez poškození" }, "ok"),
      item(3, { umisteni: "Koupelna", vybaveni: "vana, umyvadlo, pračka", stav_popis: "bez poškození" }, "ok"),
    ],
    nextDue: null,
  },
  "prejimky-nemovitosti": {
    site: { name: "Byt B-204, Rezidence Ukázka", street: "Zahradní 8", city: "Brno", zip: "616 00" },
    client: { name: "Lucie Ukázková (ukázka)" },
    data: {
      druh: "byt",
      jednotka: "B-204",
      zhotovitel: "Ukázkový developer a.s.",
      plocha: 68,
      mereni: "Rovinnost podlah 2 m latí, funkce vody a topení, zásuvky zkoušečkou.",
      doporuceni_prevzeti: "prevzit_vyhrady",
      zaver: "Byt je dokončený, zjištěné vady nebrání užívání. Nejzávažnější je nerovnost podlahy v obývacím pokoji.",
      reklamace: "1. Obývací pokoj – podlaha: odchylka rovinnosti 5 mm/2 m – vyrovnat.\n2. Koupelna – obklad: odštípnutý roh obkladačky u vany – vyměnit.",
    },
    items: [
      item(0, { umisteni: "Vstup a chodba" }, "ok"),
      item(1, { umisteni: "Obývací pokoj" }, "defect", [
        { code: "podlahy", label: "Podlahy (rovinnost, poškození, lišty)", description: "Odchylka rovinnosti podlahy 5 mm na 2 m u okna.", measure: "Reklamovat – vyrovnat podlahu.", deadline: null },
      ]),
      item(2, { umisteni: "Koupelna" }, "defect", [
        { code: "obklady", label: "Obklady a dlažby (spáry, odštípnutí, duté místo)", description: "Odštípnutý roh obkladačky u vany.", measure: "Reklamovat – vyměnit obkladačku.", deadline: null },
      ]),
      item(3, { umisteni: "Balkon / terasa" }, "missing", [], "Nepřístupné – zamčeno."),
    ],
    nextDue: null,
  },
};
