import type { TemplateWeb } from "../web-types";

export const web: TemplateWeb = {
  seoTitle: "Kontrola hasicích přístrojů – protokol v mobilu",
  seoDescription:
    "Doklad o kontrole provozuschopnosti hasicích přístrojů přímo na místě. Fotka štítku, AI vyplní údaje, podpis prstem, PDF e-mailem. 14 dní zdarma.",
  headline: "Doklad o kontrole hasicích přístrojů hotový dřív, než odjedete od klienta",
  intro:
    "Projdete přístroje jako checklist, AI přečte štítky a navrhne popis závad. Klient podepíše prstem na mobilu a doklad mu hned odejde e-mailem.",
  audience: "Revizní technici a firmy, které kontrolují hasicí přístroje",
  pains: [
    "Večer přepisujete desítky přístrojů z papíru do Wordu nebo Excelu.",
    "Hlídáte termíny kontrol u klientů v sešitu nebo v hlavě.",
    "Klient čeká na doklad několik dní.",
  ],
  features: [
    { title: "Přístroje jako checklist", text: "U každého přístroje jeden klik: vyhovuje, závada, vyřadit. Vše v pořádku označíte najednou." },
    { title: "AI čte štítky", text: "Vyfoťte štítek – typ, výrobce, rok výroby a hasivo se vyplní samy. Vy jen zkontrolujete." },
    { title: "Evidence u klienta", text: "Přístroje zůstávají uložené u objektu. Příští rok je jen projdete a změníte, co se změnilo." },
    { title: "Tlakové zkoušky v evidenci", text: "U každého přístroje je rok poslední tlakové zkoušky, prošlou zkoušku označíte jako závadu jedním klikem." },
  ],
  faq: [
    {
      q: "Odpovídá doklad požadavkům vyhlášky?",
      // [OVĚŘIT] náležitosti dokladu dle vyhlášky č. 246/2001 Sb.
      a: "Šablona vychází z náležitostí dokladu o kontrole provozuschopnosti podle vyhlášky o požární prevenci. Obsah vždy kontrolujete a podepisujete vy jako odborně způsobilá osoba.",
    },
    { q: "Zvládne to i objekt se stovkou přístrojů?", a: "Ano. Přístroje se zadávají po jednom řádku, hromadně označíte ty v pořádku a řešíte jen výjimky." },
    { q: "Můžu na doklad dát číslo svého oprávnění?", a: "Ano, v nastavení vyplníte číslo osvědčení a tiskne se na každý doklad i s vaším podpisem." },
  ],
};
