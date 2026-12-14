/**
 * ŠABLONA: Kontrola hasicích přístrojů
 * Vše odborné je zde v konfiguraci – změny bez zásahu do kódu aplikace.
 *
 * [OVĚŘIT] Přesný výčet náležitostí dokladu dle § 9 vyhlášky č. 246/2001 Sb.
 *          v platném znění a lhůty tlakových zkoušek dle výrobce a ČSN ISO 11602-2.
 */
import { TEMPLATES } from "../registry";
import type { TemplateConfig } from "../types";

const config: TemplateConfig = {
  meta: TEMPLATES["hasicske-pristroje"],
  mode: "equipment",
  certificateLabel: "Číslo osvědčení / oprávnění technika PO",
  dateLabel: "Datum kontroly",
  clientLabel: "Provozovatel",
  parties: { technician: "Technik", customer: "Zástupce provozovatele", customerAbsentAllowed: true },

  equipment: {
    singular: "hasicí přístroj",
    plural: "hasicí přístroje",
    texts: {
      item: "Přístroj č. {n}",
      step: "Přístroje",
      add: "Přidat přístroj",
      dataTitle: "Údaje přístroje",
      tableTitle: "Seznam kontrolovaných přístrojů",
      emptyHint: "Přidejte první přístroj a vyfoťte jeho štítek. Příště se seznam předvyplní.",
      bulkOk: "v pořádku",
    },
    conclusion: {
      allOk: "Všechny kontrolované hasicí přístroje ({ok} ks) jsou provozuschopné.",
      withDefects: "Provozuschopných: {ok} ks. Neprovozuschopné nebo chybějící: {bad} ks – {list}.",
    },
    labelPhoto: { title: "Typový štítek", hint: "Vyfoťte štítek – AI přečte výrobce, typ, náplň, výrobní číslo a rok výroby." },
    titleFields: ["druh", "typ", "napln"],
    fields: [
      { key: "inventarni_cislo", label: "Poř. / inv. číslo", type: "text", half: true, inTable: true, aiFillable: false },
      {
        key: "umisteni",
        label: "Umístění",
        type: "text",
        required: true,
        placeholder: "např. 2. NP, chodba u výtahu",
        inTable: true,
        ai: "Umístění přístroje v objektu, jen pokud je uvedeno v poznámce. Ze štítku se nečte.",
      },
      {
        key: "druh",
        label: "Druh hasiva",
        type: "select",
        required: true,
        half: true,
        inTable: true,
        options: [
          { value: "práškový", label: "Práškový" },
          { value: "CO2", label: "Sněhový (CO₂)" },
          { value: "pěnový", label: "Pěnový" },
          { value: "vodní", label: "Vodní" },
          { value: "vodní s přísadou", label: "Vodní s přísadou" },
          { value: "tukový (F)", label: "Na tuky (F)" },
          { value: "jiný", label: "Jiný" },
        ],
        ai: "Podle typového označení: P = práškový, S nebo CO2 = sněhový (CO2), V = vodní, F = tukový.",
      },
      { key: "typ", label: "Typové označení", type: "text", half: true, inTable: true, placeholder: "např. P6Če", ai: "Typové označení přesně jak je na štítku, např. P6Če, S5KTe, V9Ti." },
      { key: "napln", label: "Náplň", type: "text", half: true, inTable: true, placeholder: "např. 6 kg", ai: "Hmotnost nebo objem náplně s jednotkou, např. '6 kg' nebo '9 l'." },
      { key: "hasici_schopnost", label: "Hasicí schopnost", type: "text", half: true, placeholder: "např. 34A 233B C", ai: "Hasicí schopnost přesně ze štítku, např. '34A 233B C'." },
      { key: "vyrobce", label: "Výrobce", type: "text", half: true, inTable: false },
      { key: "vyrobni_cislo", label: "Výrobní číslo", type: "text", half: true, inTable: true },
      { key: "rok_vyroby", label: "Rok výroby", type: "number", half: true, inTable: true, ai: "Čtyřmístný rok výroby." },
      {
        key: "tlakova_zkouska",
        label: "Poslední tlaková zkouška (rok)",
        type: "number",
        half: true,
        ai: "Rok poslední periodické tlakové zkoušky, pokud je vyznačen (štítek, razítko). Jinak prázdné.",
        verify: "Lhůty periodických tlakových zkoušek dle výrobce a normy.",
      },
    ],
    results: [
      { value: "ok", label: "V pořádku", short: "OK", tone: "ok" },
      { value: "defect", label: "Závada", short: "Závada", tone: "warn" },
      { value: "retired", label: "Vyřazen", short: "Vyřazen", tone: "danger" },
      { value: "missing", label: "Nenalezen", short: "Nenalezen", tone: "muted" },
    ],
    defects: [
      { code: "plomba", label: "Porušená plomba / pojistka", measure: "Doplnit plombu a ověřit náplň." },
      { code: "hadice", label: "Poškozená hadice / hubice", measure: "Vyměnit hadici." },
      { code: "tlak", label: "Nízký tlak (manometr mimo zelené pole)", measure: "Přístroj opravit a znovu naplnit." },
      { code: "navod", label: "Chybí nebo nečitelný návod", measure: "Doplnit štítek s návodem k použití." },
      { code: "tlakova", label: "Prošlá tlaková zkouška", measure: "Provést periodickou tlakovou zkoušku." },
      { code: "pristup", label: "Nepřístupné umístění", measure: "Zajistit volný přístup k přístroji." },
      { code: "znaceni", label: "Chybí značení umístění", measure: "Doplnit bezpečnostní značku umístění." },
      { code: "koroze", label: "Koroze / mechanické poškození nádoby", measure: "Přístroj vyřadit z provozu a nahradit." },
      { code: "drzak", label: "Chybí nebo je poškozený držák", measure: "Doplnit/opravit držák." },
    ],
  },

  sections: [
    {
      key: "zaver",
      title: "Závěr kontroly",
      fields: [
        {
          key: "zaver",
          label: "Celkový závěr",
          type: "textarea",
          required: true,
          ai: "Jednou až dvěma větami: zda jsou přístroje provozuschopné; pokud ne, které (podle poř. čísla a umístění).",
        },
        {
          key: "doporuceni",
          label: "Doporučení provozovateli",
          type: "textarea",
          ai: "Stručný věcný seznam opatření z nalezených závad (např. 'Doplnit 2 ks práškových přístrojů 6 kg ...'). Prázdné, pokud nejsou závady.",
        },
        { key: "poznamka", label: "Poznámka", type: "textarea", aiFillable: false },
      ],
    },
  ],

  ai: {
    system:
      "Jste asistent technika požární ochrany v České republice. Pomáháte vyplnit doklad o kontrole " +
      "provozuschopnosti hasicích přístrojů. Píšete věcnou odbornou češtinou, stručně, bez zdvořilostních frází.",
    label:
      "Na fotkách je typový štítek (případně celý) hasicího přístroje. Přečtěte z nich údaje do polí. " +
      "Pokud údaj na fotce není čitelný nebo chybí, vraťte value null a confidence 'low'.",
    defect:
      "Technik našel u hasicího přístroje závadu. Z vybraného typu závady, jeho poznámky a případné fotky " +
      "navrhněte přesnou formulaci závady do dokladu a doporučené opatření. Nevymýšlejte okolnosti, které nejsou uvedené.",
    fill:
      "Z výsledků kontroly jednotlivých přístrojů navrhněte celkový závěr a doporučení provozovateli.",
  },

  pdf: {
    title: "Doklad o kontrole provozuschopnosti hasicích přístrojů",
    legalBasis: "Kontrola provedena dle zákona č. 133/1985 Sb. a vyhlášky č. 246/2001 Sb., o požární prevenci, v platném znění.", // [OVĚŘIT]
    declaration: "Technik prohlašuje, že kontrolu provedl osobně a údaje v dokladu odpovídají skutečnosti.",
  },

  nextDue: { months: 12, remindClientDaysBefore: 30, remindTechnicianDaysBefore: 30 },

  email: {
    subject: "Doklad o kontrole hasicích přístrojů – {objekt}",
    body:
      "Dobrý den,\n\nv příloze posíláme doklad o kontrole provozuschopnosti hasicích přístrojů ze dne {datum} " +
      "(objekt: {objekt}).\n\nPříští kontrola: {pristi_kontrola}.\n\nS pozdravem\n{technik}\n{firma}",
  },
};

export default config;
