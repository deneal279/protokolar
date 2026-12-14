/**
 * Ukázková (fiktivní) data – pro „Vyzkoušet na ukázkových datech“, ukázkové PDF a náhled.
 * Firmy a osoby jsou vymyšlené.
 */
import type { ProtocolItem, ProtocolSnapshot } from "@/lib/protocol/types";

export const DEMO_COMPANY = {
  name: "Ukázková firma s.r.o.",
  ico: "12345678",
  street: "Hasičská 12",
  city: "Brno",
  zip: "602 00",
  phone: "+420 600 000 000",
  email: "info@ukazkova-firma.cz",
};

export const DEMO_CLIENT = {
  name: "Pekárna U Mlýna s.r.o. (ukázka)",
  ico: "87654321",
  street: "Mlýnská 5",
  city: "Kuřim",
  zip: "664 34",
  contact_person: "Jana Ukázková",
  email: "jana@example.com",
  phone: "+420 700 000 000",
};

export const DEMO_SITE = { name: "Provozovna Kuřim", street: "Mlýnská 5", city: "Kuřim", zip: "664 34" };

export const DEMO_EXTINGUISHERS = [
  { inventarni_cislo: "1", umisteni: "Přízemí, vstup u schodiště", druh: "práškový", typ: "P6Če", napln: "6 kg", hasici_schopnost: "34A 233B C", vyrobce: "Hasičská technika (ukázka)", vyrobni_cislo: "PX-104221", rok_vyroby: 2019, tlakova_zkouska: 2024 },
  { inventarni_cislo: "2", umisteni: "Výrobna, u pece", druh: "CO2", typ: "S5KTe", napln: "5 kg", hasici_schopnost: "89B", vyrobce: "Hasičská technika (ukázka)", vyrobni_cislo: "SX-55120", rok_vyroby: 2020, tlakova_zkouska: 2025 },
  { inventarni_cislo: "3", umisteni: "Výrobna, rozvaděč", druh: "CO2", typ: "S5KTe", napln: "5 kg", hasici_schopnost: "89B", vyrobce: "Hasičská technika (ukázka)", vyrobni_cislo: "SX-55121", rok_vyroby: 2020, tlakova_zkouska: 2025 },
  { inventarni_cislo: "4", umisteni: "Sklad, u vrat", druh: "práškový", typ: "P6Če", napln: "6 kg", hasici_schopnost: "34A 233B C", vyrobce: "Hasičská technika (ukázka)", vyrobni_cislo: "PX-099812", rok_vyroby: 2016, tlakova_zkouska: 2021 },
  { inventarni_cislo: "5", umisteni: "Kancelář, 1. NP", druh: "práškový", typ: "P2Če", napln: "2 kg", hasici_schopnost: "13A 89B C", vyrobce: "Hasičská technika (ukázka)", vyrobni_cislo: "PX-120034", rok_vyroby: 2022, tlakova_zkouska: null },
  { inventarni_cislo: "6", umisteni: "Kuchyňka zaměstnanců", druh: "tukový (F)", typ: "F6", napln: "6 l", hasici_schopnost: "13A 75F", vyrobce: "Hasičská technika (ukázka)", vyrobni_cislo: "FX-3011", rok_vyroby: 2023, tlakova_zkouska: null },
];

export function demoItems(): ProtocolItem[] {
  return DEMO_EXTINGUISHERS.map((d, i) => ({
    id: `demo-${i}`,
    equipment_id: null,
    position: i,
    result: i === 3 ? "defect" : "ok",
    data: d,
    ai_meta: {},
    defects:
      i === 3
        ? [
            {
              code: "tlak",
              label: "Nízký tlak (manometr mimo zelené pole)",
              description: "Ručička manometru je v červeném poli, přístroj není natlakován na provozní tlak.",
              measure: "Přístroj opravit a znovu naplnit.",
              deadline: "2026-12-31",
            },
          ]
        : [],
    note: null,
  }));
}

export function demoSnapshot(): ProtocolSnapshot {
  return {
    company: { ...DEMO_COMPANY },
    technician: { name: "Jan Ukázka", certificate: "TPO-0000/2026 (ukázka)" },
    client: DEMO_CLIENT,
    site: DEMO_SITE,
    signatures: [],
  };
}
