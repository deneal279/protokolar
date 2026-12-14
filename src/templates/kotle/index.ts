/**
 * ŠABLONA: Kontrola technického stavu a provozu kotle na pevná paliva
 * Vše odborné je zde v konfiguraci – změny bez zásahu do kódu aplikace.
 *
 * [OVĚŘIT] § 17 odst. 1 písm. h) zákona č. 201/2012 Sb., o ochraně ovzduší (kontrola 1× za 3 kalendářní roky,
 *          zdroje 10–300 kW na pevná paliva napojené na teplovodní soustavu ÚT), náležitosti dokladu dle
 *          prováděcího předpisu a požadavek proškolení osoby výrobcem.
 */
import { TEMPLATES } from "../registry";
import type { TemplateConfig } from "../types";

const config: TemplateConfig = {
  meta: TEMPLATES.kotle,
  mode: "equipment",
  certificateLabel: "Číslo oprávnění / osvědčení výrobce",
  dateLabel: "Datum kontroly",
  clientLabel: "Provozovatel",
  parties: { technician: "Kontrolu provedl", customer: "Provozovatel", customerAbsentAllowed: true },

  equipment: {
    singular: "kotel",
    plural: "kotle",
    titleFields: ["vyrobce", "typ"],
    texts: {
      item: "Kotel č. {n}",
      step: "Kotel",
      add: "Přidat další kotel",
      dataTitle: "Údaje o kotli",
      tableTitle: "Kontrolovaný zdroj",
      emptyHint: "Přidejte kotel a vyfoťte jeho výrobní štítek – AI přečte výrobce, typ, výkon a třídu.",
      bulkOk: null,
    },
    conclusion: {
      allOk: "Kotel je ve vyhovujícím technickém stavu a je provozován v souladu s pokyny výrobce.",
      withDefects: "Kontrolou byly zjištěny nedostatky ({list}). Provozovatel je povinen je odstranit.",
    },
    labelPhoto: { title: "Výrobní štítek kotle", hint: "Vyfoťte štítek – AI přečte výrobce, typ, výrobní číslo, rok výroby, výkon a třídu kotle." },
    generalPhotos: { title: "Fotky kotle a kotelny", hint: "Celkový pohled, napojení na komín, akumulační nádrž, palivo." },
    defaultItems: [{ inventarni_cislo: "1", umisteni: "Kotelna" }],
    fields: [
      { key: "inventarni_cislo", label: "Č.", type: "text", half: true, aiFillable: false },
      { key: "umisteni", label: "Umístění", type: "text", half: true, required: true, placeholder: "např. kotelna v 1. PP", inTable: true },
      { key: "vyrobce", label: "Výrobce", type: "text", half: true, required: true, inTable: true },
      { key: "typ", label: "Typ / model", type: "text", half: true, required: true, inTable: true },
      { key: "vyrobni_cislo", label: "Výrobní číslo", type: "text", half: true, inTable: true },
      { key: "rok_vyroby", label: "Rok výroby", type: "number", half: true, ai: "Čtyřmístný rok výroby." },
      { key: "vykon", label: "Jmenovitý tepelný výkon", type: "number", unit: "kW", half: true, required: true, inTable: true, ai: "Jmenovitý tepelný výkon v kW (jen číslo)." },
      {
        key: "trida",
        label: "Třída kotle (ČSN EN 303-5)",
        type: "select",
        half: true,
        inTable: true,
        options: [
          { value: "1", label: "1. třída" },
          { value: "2", label: "2. třída" },
          { value: "3", label: "3. třída" },
          { value: "4", label: "4. třída" },
          { value: "5", label: "5. třída" },
          { value: "ekodesign", label: "Ekodesign" },
          { value: "neuvedena", label: "Neuvedena" },
        ],
        ai: "Emisní třída dle ČSN EN 303-5 ze štítku (1–5) nebo 'ekodesign'. Pokud není na štítku, null.",
        verify: "Kotle 1. a 2. třídy nesmí být od 1. 9. 2024 provozovány – ověřit aktuální znění.",
      },
      {
        key: "dodavka_paliva",
        label: "Dodávka paliva",
        type: "select",
        half: true,
        options: [
          { value: "rucni", label: "Ruční" },
          { value: "samocinna", label: "Samočinná (automatická)" },
        ],
      },
      { key: "palivo_vyrobce", label: "Palivo dle výrobce", type: "text", half: true, placeholder: "např. hnědé uhlí ořech 2, dřevo" },
    ],
    results: [
      { value: "ok", label: "Vyhovuje", short: "Vyhovuje", tone: "ok" },
      { value: "defect", label: "Vyhovuje s výhradami", short: "S výhradami", tone: "warn" },
      { value: "retired", label: "Nevyhovuje", short: "Nevyhovuje", tone: "danger" },
    ],
    defects: [
      { code: "palivo", label: "Spalováno palivo, které výrobce nepředepisuje", measure: "Používat pouze palivo předepsané výrobcem kotle." },
      { code: "akumulace", label: "Chybí předepsaná akumulační nádrž", measure: "Doplnit akumulační nádrž dle návodu výrobce." },
      { code: "tesnost", label: "Netěsnost dvířek / těsnicích šňůr", measure: "Vyměnit těsnicí šňůry a seřídit dvířka." },
      { code: "cisteni", label: "Zanesené teplosměnné plochy", measure: "Vyčistit teplosměnné plochy a spalinové cesty kotle." },
      { code: "kourovod", label: "Netěsný nebo poškozený kouřovod", measure: "Opravit nebo vyměnit kouřovod." },
      { code: "regulace", label: "Nefunkční regulace / termostat", measure: "Opravit regulaci kotle." },
      { code: "ochrana", label: "Nefunkční pojistné / ochranné zařízení", measure: "Neprodleně opravit pojistné zařízení, do té doby kotel neprovozovat." },
      { code: "odpady", label: "Známky spalování odpadů", measure: "Nespalovat odpady – zakázáno zákonem o ochraně ovzduší." },
      { code: "trida", label: "Kotel nesplňuje požadavky na emisní třídu", measure: "Kotel nahradit zdrojem splňujícím platné požadavky." },
    ],
  },

  sections: [
    {
      key: "provoz",
      title: "Provoz a palivo",
      fields: [
        { key: "palivo_pouzivane", label: "Skutečně používané palivo", type: "text", half: true, ai: "Palivo, které provozovatel skutečně používá (z poznámek)." },
        {
          key: "palivo_souladne",
          label: "Palivo odpovídá pokynům výrobce",
          type: "select",
          half: true,
          options: [
            { value: "ano", label: "Ano" },
            { value: "ne", label: "Ne" },
          ],
        },
        {
          key: "akumulacni_nadrz",
          label: "Akumulační nádrž",
          type: "select",
          half: true,
          options: [
            { value: "ano", label: "Instalována" },
            { value: "ne", label: "Není" },
            { value: "nevyzaduje", label: "Výrobce nevyžaduje" },
          ],
        },
        { key: "objem_nadrze", label: "Objem nádrže", type: "number", unit: "l", half: true },
        { key: "napojeni_ut", label: "Napojení na teplovodní ústřední vytápění", type: "select", half: true, options: [{ value: "ano", label: "Ano" }, { value: "ne", label: "Ne" }] },
        { key: "doklad_kominik", label: "Předložena zpráva o kontrole spalinové cesty", type: "select", half: true, options: [{ value: "ano", label: "Ano" }, { value: "ne", label: "Ne" }] },
      ],
    },
    {
      key: "zaver",
      title: "Závěr kontroly",
      fields: [
        {
          key: "vysledek",
          label: "Celkové hodnocení",
          type: "select",
          required: true,
          half: true,
          options: [
            { value: "vyhovuje", label: "Vyhovuje" },
            { value: "vyhovuje_vyhrady", label: "Vyhovuje s výhradami" },
            { value: "nevyhovuje", label: "Nevyhovuje" },
          ],
          ai: "Podle výsledku kotle: 'vyhovuje', 'vyhovuje_vyhrady' nebo 'nevyhovuje'.",
        },
        { key: "zaver", label: "Hodnocení technického stavu a provozu", type: "textarea", required: true, ai: "2–4 věty: technický stav kotle, soulad provozu s pokyny výrobce, použité palivo." },
        { key: "doporuceni", label: "Doporučení provozovateli", type: "textarea", ai: "Konkrétní opatření ke zjištěným nedostatkům; prázdné, pokud nejsou." },
        { key: "poznamka", label: "Poznámka", type: "textarea", aiFillable: false },
      ],
    },
  ],

  ai: {
    system:
      "Jste asistent technika, který v České republice provádí kontroly technického stavu a provozu kotlů na pevná paliva. " +
      "Píšete věcnou odbornou češtinou, stručně, bez zdvořilostních frází.",
    label:
      "Na fotkách je výrobní štítek kotle na pevná paliva. Přečtěte z něj údaje do polí. " +
      "Nečitelné nebo chybějící údaje vraťte jako null s confidence 'low'.",
    defect:
      "Technik zjistil u kotle nedostatek. Z vybraného typu, poznámky a fotky navrhněte přesnou formulaci do protokolu a opatření. Nic nedomýšlejte.",
    fill: "Z údajů o kotli, výsledku kontroly, nedostatků a poznámek technika navrhněte hodnocení a doporučení.",
  },

  pdf: {
    title: "Doklad o kontrole technického stavu a provozu stacionárního spalovacího zdroje na pevná paliva",
    legalBasis: "Kontrola dle § 17 odst. 1 písm. h) zákona č. 201/2012 Sb., o ochraně ovzduší, v platném znění.", // [OVĚŘIT]
    declaration: "Osoba provádějící kontrolu prohlašuje, že je k této činnosti oprávněna (proškolena výrobcem) a údaje odpovídají skutečnosti.",
  },

  nextDue: { months: 36, remindClientDaysBefore: 60, remindTechnicianDaysBefore: 60 }, // [OVĚŘIT] 1× za 3 kalendářní roky

  email: {
    subject: "Doklad o kontrole kotle – {objekt}",
    body:
      "Dobrý den,\n\nv příloze posíláme doklad o kontrole technického stavu a provozu kotle ze dne {datum} (objekt: {objekt}).\n" +
      "Doklad si prosím uschovejte – na vyžádání ho předkládáte obecnímu úřadu.\n\nPříští kontrola: {pristi_kontrola}.\n\nS pozdravem\n{technik}\n{firma}",
  },
};

export default config;
