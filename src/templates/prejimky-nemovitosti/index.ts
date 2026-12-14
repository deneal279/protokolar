/**
 * ŠABLONA: Přejímka nemovitosti (novostavba, byt od developera, rekonstrukce)
 * Zpráva o vadách po místnostech s fotkami a reklamačním seznamem.
 *
 * [OVĚŘIT] Formulace k právům z vadného plnění (§ 2099 a násl., § 2615 a násl. občanského zákoníku)
 *          a rozlišení vad bránících / nebránících užívání.
 */
import { TEMPLATES } from "../registry";
import type { TemplateConfig } from "../types";

const parts = ["Vstup a chodba", "Kuchyně / kuchyňský kout", "Obývací pokoj", "Ložnice", "Koupelna", "WC", "Balkon / terasa", "Okna a dveře (celkově)", "Elektroinstalace", "Vytápění a vzduchotechnika"];

const config: TemplateConfig = {
  meta: TEMPLATES["prejimky-nemovitosti"],
  mode: "rooms",
  certificateLabel: "Autorizace / odbornost",
  dateLabel: "Datum přejímky",
  clientLabel: "Objednatel",
  parties: { technician: "Inspektor", customer: "Objednatel", customerAbsentAllowed: true },

  equipment: {
    singular: "místnost / část",
    plural: "místnosti a části",
    titleFields: ["umisteni"],
    subtitleField: "popis",
    texts: {
      item: "{umisteni}",
      step: "Místnosti",
      add: "Přidat místnost / část",
      dataTitle: "Místnost / část",
      tableTitle: "Přehled po místnostech",
      emptyHint: "Přidejte místnosti nebo části stavby a ke každé vady s fotkou.",
      bulkOk: "bez vad",
    },
    conclusion: {
      allOk: "Při přejímce nebyly zjištěny žádné vady. Doporučujeme nemovitost převzít.",
      withDefects: "Při přejímce byly zjištěny vady v {bad} místnostech/částech ({list}). Vady doporučujeme uplatnit u zhotovitele podle seznamu výše.",
    },
    generalPhotos: { title: "Fotky místnosti", hint: "Celkový pohled; vady fotografujte zblízka v sekci Vady." },
    defaultItems: parts.map((r, i) => ({ inventarni_cislo: String(i + 1), umisteni: r })),
    fields: [
      { key: "inventarni_cislo", label: "Pořadí", type: "text", half: true, aiFillable: false },
      { key: "umisteni", label: "Místnost / část", type: "text", half: true, required: true, inTable: true },
      { key: "popis", label: "Poznámka ke stavu", type: "textarea", inTable: true },
    ],
    results: [
      { value: "ok", label: "Bez vad", short: "Bez vad", tone: "ok" },
      { value: "defect", label: "Vady", short: "Vady", tone: "warn" },
      { value: "missing", label: "Nepřístupné", short: "Nepřístupné", tone: "muted" },
    ],
    defects: [
      { code: "omitky", label: "Omítky / malby (praskliny, nerovnosti, skvrny)", measure: "Reklamovat – opravit omítku a malbu." },
      { code: "obklady", label: "Obklady a dlažby (spáry, odštípnutí, duté místo)", measure: "Reklamovat – opravit nebo vyměnit dotčené prvky." },
      { code: "podlahy", label: "Podlahy (rovinnost, poškození, lišty)", measure: "Reklamovat – opravit podlahu." },
      { code: "okna", label: "Okna (seřízení, těsnění, poškrábání skla)", measure: "Reklamovat – seřídit / opravit / vyměnit." },
      { code: "dvere", label: "Dveře a zárubně", measure: "Reklamovat – seřídit / opravit." },
      { code: "elektro", label: "Elektroinstalace (zásuvky, vypínače, svítidla)", measure: "Reklamovat – opravit a doložit revizi." },
      { code: "zti", label: "Voda a kanalizace (netěsnost, tlak, odtok)", measure: "Reklamovat – opravit." },
      { code: "vytapeni", label: "Vytápění (nefunkční / nevyregulované)", measure: "Reklamovat – opravit a vyregulovat." },
      { code: "vlhkost", label: "Vlhkost / plíseň", measure: "Reklamovat – zjistit příčinu a odstranit." },
      { code: "nedodelek", label: "Nedodělek (chybějící prvek)", measure: "Dokončit dle smlouvy." },
    ],
  },

  sections: [
    {
      key: "predmet",
      title: "Předmět přejímky",
      fields: [
        {
          key: "druh",
          label: "Druh nemovitosti",
          type: "select",
          required: true,
          half: true,
          options: [
            { value: "byt", label: "Byt" },
            { value: "rd", label: "Rodinný dům" },
            { value: "nebytovy", label: "Nebytový prostor" },
            { value: "jine", label: "Jiné" },
          ],
          aiFillable: false,
        },
        { key: "jednotka", label: "Označení jednotky", type: "text", half: true, aiFillable: false },
        { key: "zhotovitel", label: "Developer / zhotovitel", type: "text", half: true, aiFillable: false },
        { key: "plocha", label: "Podlahová plocha", type: "number", unit: "m²", half: true, aiFillable: false },
        { key: "mereni", label: "Provedená měření", type: "textarea", placeholder: "např. rovinnost podlah 2 m latí, vlhkost zdiva, funkce vody a topení", aiFillable: false },
      ],
    },
    {
      key: "zaver",
      title: "Závěr a doporučení",
      fields: [
        {
          key: "doporuceni_prevzeti",
          label: "Doporučení",
          type: "select",
          required: true,
          half: true,
          options: [
            { value: "prevzit", label: "Převzít" },
            { value: "prevzit_vyhrady", label: "Převzít s výhradami (vady nebrání užívání)" },
            { value: "neprevzit", label: "Nepřevzít (vady brání užívání)" },
          ],
          ai: "Podle závažnosti vad: 'prevzit', 'prevzit_vyhrady' nebo 'neprevzit'. Při nejistotě confidence 'low'.",
        },
        { key: "zaver", label: "Shrnutí", type: "textarea", required: true, ai: "2–4 věty: celkový stav, nejzávažnější vady, zda brání užívání." },
        { key: "reklamace", label: "Seznam vad k reklamaci", type: "textarea", ai: "Číslovaný seznam vad k uplatnění u zhotovitele: místnost – vada – požadované řešení." },
        { key: "poznamka", label: "Poznámka", type: "textarea", aiFillable: false },
      ],
    },
  ],

  ai: {
    system:
      "Jste asistent stavebního inspektora při přejímkách nemovitostí v České republice. Píšete věcnou odbornou češtinou " +
      "srozumitelnou laikovi, stručně, bez zdvořilostních frází.",
    defect:
      "Inspektor našel vadu. Z typu, poznámky a fotky navrhněte přesný technický popis vady a požadované řešení pro reklamaci. Nic nedomýšlejte.",
    fill: "Z vad po místnostech a poznámek navrhněte doporučení k převzetí, shrnutí a seznam vad k reklamaci.",
  },

  pdf: {
    title: "Zpráva z přejímky nemovitosti",
    declaration: "Zpráva popisuje stav zjištěný vizuální prohlídkou a uvedenými měřeními v den přejímky.",
  },

  nextDue: { months: null, remindClientDaysBefore: 0, remindTechnicianDaysBefore: 0 },

  email: {
    subject: "Zpráva z přejímky – {objekt}",
    body:
      "Dobrý den,\n\nv příloze posíláme zprávu z přejímky nemovitosti ({objekt}) ze dne {datum} včetně fotodokumentace a seznamu vad k reklamaci.\n\n" +
      "S pozdravem\n{technik}\n{firma}",
  },
};

export default config;
