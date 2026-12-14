/**
 * ŠABLONA: Předávací protokol nemovitosti (byt / dům / nebytový prostor)
 * Stav po místnostech, stavy měřidel, klíče. Slouží jako důkaz stavu (např. při vracení kauce).
 *
 * [OVĚŘIT] Text prohlášení stran a návaznost na nájemní smlouvu (§ 2201 a násl. občanského zákoníku).
 */
import { TEMPLATES } from "../registry";
import type { TemplateConfig } from "../types";

const rooms = ["Předsíň", "Kuchyně", "Obývací pokoj", "Ložnice", "Koupelna", "WC", "Sklep"];

const meter = (key: string, label: string, unit: string) => [
  { key: `${key}_cislo`, label: `${label} – číslo měřidla`, type: "text" as const, half: true, aiFillable: false },
  { key: `${key}_stav`, label: `${label} – stav`, type: "text" as const, unit, half: true, aiFillable: false },
];

const config: TemplateConfig = {
  meta: TEMPLATES["predavaci-protokoly"],
  mode: "rooms",
  certificateLabel: "Zastupuje / oprávnění",
  dateLabel: "Datum předání",
  clientLabel: "Objednatel / vlastník",
  parties: { technician: "Předávající", customer: "Přebírající", customerAbsentAllowed: false },

  equipment: {
    singular: "místnost",
    plural: "místnosti",
    titleFields: ["umisteni"],
    subtitleField: "vybaveni",
    texts: {
      item: "{umisteni}",
      step: "Místnosti",
      add: "Přidat místnost",
      dataTitle: "Místnost a vybavení",
      tableTitle: "Stav nemovitosti po místnostech",
      emptyHint: "Přidejte místnosti a ke každé pár fotek stavu. Fotky jsou nejlepší důkaz.",
      bulkOk: "bez poškození",
    },
    conclusion: {
      allOk: "Nemovitost byla předána ve stavu odpovídajícím běžnému opotřebení, bez zjištěných poškození.",
      withDefects: "Nemovitost byla předána. Zjištěná poškození nebo vady: {list}. Podrobnosti viz výše a fotodokumentace.",
    },
    generalPhotos: { title: "Fotky stavu místnosti", hint: "Vyfoťte celou místnost a detaily – podlahu, stěny, okna, vybavení." },
    defaultItems: rooms.map((r, i) => ({ inventarni_cislo: String(i + 1), umisteni: r })),
    fields: [
      { key: "inventarni_cislo", label: "Pořadí", type: "text", half: true, aiFillable: false },
      { key: "umisteni", label: "Místnost", type: "text", half: true, required: true, inTable: true },
      { key: "vybaveni", label: "Vybavení", type: "textarea", placeholder: "např. kuchyňská linka, sporák, lednice, 2× skříň", inTable: true },
      { key: "stav_popis", label: "Popis stavu", type: "textarea", placeholder: "např. stěny čisté, podlaha bez poškození", inTable: true },
    ],
    results: [
      { value: "ok", label: "Bez poškození", short: "V pořádku", tone: "ok" },
      { value: "defect", label: "Poškození / vada", short: "Poškození", tone: "warn" },
    ],
    defects: [
      { code: "steny", label: "Znečištěné nebo poškozené stěny", measure: "Vymalovat / opravit omítku." },
      { code: "podlaha", label: "Poškozená podlaha", measure: "Opravit nebo vyměnit podlahovou krytinu." },
      { code: "okna", label: "Poškozená okna / žaluzie", measure: "Opravit." },
      { code: "dvere", label: "Poškozené dveře / zárubně", measure: "Opravit." },
      { code: "sanita", label: "Poškozená sanita / baterie", measure: "Opravit nebo vyměnit." },
      { code: "spotrebic", label: "Nefunkční spotřebič", measure: "Opravit nebo vyměnit spotřebič." },
      { code: "nabytek", label: "Poškozený nábytek / linka", measure: "Opravit." },
      { code: "chybi", label: "Chybějící vybavení", measure: "Doplnit nebo uhradit." },
      { code: "uklid", label: "Neuklizeno", measure: "Provést úklid." },
    ],
  },

  sections: [
    {
      key: "predani",
      title: "Předání",
      fields: [
        {
          key: "typ",
          label: "Druh předání",
          type: "select",
          required: true,
          half: true,
          options: [
            { value: "najem_zacatek", label: "Předání nájemci (začátek nájmu)" },
            { value: "najem_konec", label: "Vrácení pronajímateli (konec nájmu)" },
            { value: "prodej", label: "Předání kupujícímu" },
            { value: "jine", label: "Jiné" },
          ],
          aiFillable: false,
        },
        { key: "smlouva", label: "Smlouva ze dne", type: "date", half: true, aiFillable: false },
        { key: "prebirajici_jmeno", label: "Přebírající (jméno, kontakt)", type: "text", required: true, aiFillable: false },
      ],
    },
    {
      key: "meridla",
      title: "Stavy měřidel",
      description: "Opište čísla a stavy měřidel. Doporučujeme každé měřidlo i vyfotit.",
      fields: [
        ...meter("elektrina", "Elektřina", "kWh"),
        ...meter("voda_studena", "Voda studená", "m³"),
        ...meter("voda_tepla", "Voda teplá", "m³"),
        ...meter("plyn", "Plyn", "m³"),
        { key: "teplo", label: "Teplo / rozdělovače topných nákladů", type: "textarea", aiFillable: false },
      ],
    },
    {
      key: "klice",
      title: "Klíče a doklady",
      fields: [
        { key: "klice", label: "Předané klíče", type: "textarea", required: true, placeholder: "např. 2× vchod, 2× byt, 1× schránka, 1× sklep", aiFillable: false },
        { key: "doklady", label: "Předané doklady a návody", type: "textarea", aiFillable: false },
      ],
    },
    {
      key: "zaver",
      title: "Závěr",
      fields: [
        { key: "zaver", label: "Celkový stav nemovitosti", type: "textarea", required: true, ai: "1–3 věty o celkovém stavu a případných poškozeních po místnostech." },
        { key: "dohoda", label: "Dohoda stran", type: "textarea", placeholder: "např. nájemce do 14 dnů vymaluje kuchyň; srážka z kauce 2 000 Kč", ai: "Jen pokud je dohoda uvedena v poznámkách. Jinak null." },
        { key: "poznamka", label: "Poznámka", type: "textarea", aiFillable: false },
      ],
    },
  ],

  ai: {
    system:
      "Jste asistent při předávání nemovitostí v České republice. Píšete věcnou, neutrální češtinou (protokol podepisují obě strany), stručně.",
    defect:
      "Při předání bylo zjištěno poškození. Z typu, poznámky a fotky navrhněte věcný a neutrální popis do protokolu a navržené řešení. Nic nedomýšlejte, nehodnoťte vinu.",
    fill: "Z popisu místností, poškození a poznámek navrhněte celkový stav nemovitosti a případnou dohodu stran.",
  },

  pdf: {
    title: "Předávací protokol nemovitosti",
    declaration: "Strany svým podpisem potvrzují, že stav nemovitosti, stavy měřidel a předané klíče odpovídají tomuto protokolu.",
  },

  nextDue: { months: null, remindClientDaysBefore: 0, remindTechnicianDaysBefore: 0 },

  email: {
    subject: "Předávací protokol – {objekt}",
    body:
      "Dobrý den,\n\nv příloze posíláme podepsaný předávací protokol ({objekt}) ze dne {datum}.\n" +
      "Protokol obsahuje stav po místnostech, stavy měřidel a fotodokumentaci.\n\nS pozdravem\n{technik}\n{firma}",
  },
};

export default config;
