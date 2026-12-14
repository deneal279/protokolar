/**
 * ŠABLONA: Čištění a kontrola spalinové cesty (kominík)
 *
 * [OVĚŘIT] Nařízení vlády č. 91/2010 Sb., o podmínkách požární bezpečnosti při provozu komínů, kouřovodů
 *          a spotřebičů paliv (lhůty čištění a kontrol podle paliva a výkonu, vzor zprávy v příloze),
 *          vyhláška č. 34/2016 Sb. (revize spalinové cesty) a požadavky ČSN 73 4201.
 */
import { TEMPLATES } from "../registry";
import type { TemplateConfig } from "../types";

const yesNo = [
  { value: "ano", label: "Ano" },
  { value: "ne", label: "Ne" },
];

const config: TemplateConfig = {
  meta: TEMPLATES.kominici,
  mode: "equipment",
  certificateLabel: "Číslo živnostenského oprávnění / osvědčení",
  dateLabel: "Datum provedení",
  clientLabel: "Objednatel",
  parties: { technician: "Kominík", customer: "Vlastník / provozovatel", customerAbsentAllowed: true },

  equipment: {
    singular: "spalinová cesta",
    plural: "spalinové cesty",
    titleFields: ["oznaceni", "spotrebic_druh"],
    texts: {
      item: "Spalinová cesta č. {n}",
      step: "Spalinové cesty",
      add: "Přidat spalinovou cestu",
      dataTitle: "Spalinová cesta a spotřebič",
      tableTitle: "Kontrolované spalinové cesty",
      emptyHint: "Přidejte spalinovou cestu (komín) a k ní připojený spotřebič. Štítek spotřebiče přečte AI.",
      bulkOk: "bez závad",
    },
    subtitleField: "umisteni",
    conclusion: {
      allOk: "Spalinové cesty ({ok}) jsou bez závad a schopné bezpečného provozu.",
      withDefects: "U {bad} spalinových cest byly zjištěny nedostatky ({list}). Do jejich odstranění je provoz omezen podle závěru zprávy.",
    },
    labelPhoto: { title: "Štítek spotřebiče", hint: "Vyfoťte štítek kotle / kamen – AI přečte druh, výrobce, výkon a palivo." },
    generalPhotos: { title: "Fotky spalinové cesty", hint: "Ústí komína, vybírací/čisticí otvor, kouřovod, zjištěné vady." },
    defaultItems: [{ inventarni_cislo: "1" }],
    fields: [
      { key: "inventarni_cislo", label: "Č.", type: "text", half: true, aiFillable: false },
      { key: "oznaceni", label: "Označení spalinové cesty", type: "text", half: true, placeholder: "např. komín K1", inTable: true },
      { key: "umisteni", label: "Umístění", type: "text", required: true, placeholder: "např. RD, obývací pokoj / kotelna", inTable: true },
      {
        key: "druh_cesty",
        label: "Druh spalinové cesty",
        type: "select",
        half: true,
        options: [
          { value: "zděný", label: "Zděný komín" },
          { value: "systémový", label: "Systémový komín" },
          { value: "vložkovaný", label: "Komín s vložkou" },
          { value: "kouřovod", label: "Kouřovod" },
          { value: "jiný", label: "Jiný" },
        ],
      },
      { key: "prurez", label: "Průřez průduchu", type: "text", half: true, placeholder: "např. Ø 150 mm" },
      { key: "spotrebic_druh", label: "Spotřebič", type: "text", half: true, required: true, placeholder: "např. kotel, krbová kamna", inTable: true },
      { key: "spotrebic_vyrobce", label: "Výrobce a typ spotřebiče", type: "text", half: true },
      {
        key: "palivo",
        label: "Palivo",
        type: "select",
        half: true,
        required: true,
        inTable: true,
        options: [
          { value: "pevné", label: "Pevné" },
          { value: "kapalné", label: "Kapalné" },
          { value: "plynné", label: "Plynné" },
        ],
        ai: "Druh paliva spotřebiče: 'pevné', 'kapalné' nebo 'plynné'.",
      },
      { key: "vykon", label: "Výkon spotřebiče", type: "number", unit: "kW", half: true, inTable: true },
      {
        key: "provedeno",
        label: "Provedené úkony",
        type: "select",
        half: true,
        required: true,
        inTable: true,
        options: [
          { value: "kontrola a čištění", label: "Kontrola a čištění" },
          { value: "kontrola", label: "Kontrola" },
          { value: "čištění", label: "Čištění" },
          { value: "kontrola, čištění a vybírání TZL", label: "Kontrola, čištění a vybírání tuhých znečišťujících látek" },
        ],
      },
    ],
    results: [
      { value: "ok", label: "Bez závad", short: "Bez závad", tone: "ok" },
      { value: "defect", label: "Odstranitelné závady", short: "Závady", tone: "warn" },
      { value: "retired", label: "Nelze provozovat", short: "Nelze provozovat", tone: "danger" },
    ],
    defects: [
      { code: "dehet", label: "Usazeniny dehtu / lesklé saze", measure: "Provést vypálení nebo vyfrézování průduchu, upravit způsob provozu spotřebiče." },
      { code: "trhliny", label: "Trhliny nebo netěsnost průduchu", measure: "Opravit spalinovou cestu (vyvložkování), do opravy neprovozovat." },
      { code: "kourovod", label: "Netěsný / zkorodovaný kouřovod", measure: "Vyměnit kouřovod." },
      { code: "dvirka", label: "Chybí nebo netěsní vybírací / čisticí dvířka", measure: "Osadit těsná komínová dvířka." },
      { code: "vzdalenost", label: "Nedodržena vzdálenost od hořlavých hmot", measure: "Zajistit předepsanou vzdálenost nebo tepelnou izolaci." },
      { code: "usti", label: "Poškozené ústí / komínová hlava", measure: "Opravit komínovou hlavu." },
      { code: "pristup", label: "Nebezpečný přístup ke komínu", measure: "Zajistit bezpečný přístup (lávka, stupadla)." },
      { code: "tah", label: "Nedostatečný tah", measure: "Prověřit dimenzi a výšku komína, případně provést revizi." },
      { code: "revize", label: "Nutná revize spalinové cesty", measure: "Zajistit revizi spalinové cesty revizním technikem." },
    ],
  },

  sections: [
    {
      key: "zaver",
      title: "Závěr",
      fields: [
        {
          key: "provoz",
          label: "Spalinová cesta je schopna bezpečného provozu",
          type: "select",
          required: true,
          half: true,
          options: [
            { value: "ano", label: "Ano" },
            { value: "ano_podminky", label: "Ano, za podmínek uvedených v doporučení" },
            { value: "ne", label: "Ne – provoz zakázán do odstranění závad" },
          ],
        },
        { key: "revize_nutna", label: "Doporučena revize spalinové cesty", type: "select", half: true, options: yesNo },
        { key: "zaver", label: "Zjištění", type: "textarea", required: true, ai: "Věcný popis stavu spalinových cest a zjištěných nedostatků (2–4 věty)." },
        { key: "doporuceni", label: "Doporučení a lhůty", type: "textarea", ai: "Opatření ke zjištěným nedostatkům s lhůtou; prázdné, pokud nejsou." },
        { key: "poznamka", label: "Poznámka", type: "textarea", aiFillable: false },
      ],
    },
  ],

  ai: {
    system:
      "Jste asistent kominíka v České republice. Pomáháte vyplnit zprávu o provedení čištění a kontroly spalinové cesty. " +
      "Píšete věcnou odbornou češtinou, stručně, bez zdvořilostních frází.",
    label:
      "Na fotkách je typový štítek spotřebiče paliv (kotel, kamna, krbová vložka). Přečtěte údaje do polí. " +
      "Nečitelné nebo chybějící údaje vraťte jako null s confidence 'low'.",
    defect:
      "Kominík zjistil závadu spalinové cesty. Z vybraného typu, poznámky a fotky navrhněte přesnou formulaci do zprávy a opatření. Nic nedomýšlejte.",
    fill: "Z výsledků kontroly spalinových cest, závad a poznámek navrhněte zjištění a doporučení.",
  },

  pdf: {
    title: "Zpráva o provedení čištění a kontroly spalinové cesty",
    legalBasis: "Dle nařízení vlády č. 91/2010 Sb., o podmínkách požární bezpečnosti při provozu komínů, kouřovodů a spotřebičů paliv.", // [OVĚŘIT]
    declaration: "Kominík prohlašuje, že úkony provedl osobně a údaje ve zprávě odpovídají skutečnosti.",
  },

  nextDue: { months: 12, remindClientDaysBefore: 30, remindTechnicianDaysBefore: 30 }, // [OVĚŘIT] lhůty podle paliva a výkonu

  email: {
    subject: "Zpráva o kontrole spalinové cesty – {objekt}",
    body:
      "Dobrý den,\n\nv příloze posíláme zprávu o provedení čištění a kontroly spalinové cesty ze dne {datum} (objekt: {objekt}).\n" +
      "Zprávu si prosím uschovejte (např. pro pojišťovnu).\n\nPříští kontrola: {pristi_kontrola}.\n\nS pozdravem\n{technik}\n{firma}",
  },
};

export default config;
