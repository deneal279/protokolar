/**
 * Hlavní nastavení aplikace. Název aplikace měňte JEN zde.
 */
export const APP = {
  /** Pracovní název aplikace (zobrazuje se v UI, e-mailech, PDF). */
  name: "protokolář.cz",
  /** Krátký slogan. */
  tagline: "Protokoly hotové přímo na místě. Za pár minut.",
  /** Délka zkušební doby ve dnech. */
  trialDays: 14,
  /** Max. počet protokolů ve zkušební době (končí, co nastane dřív). */
  trialProtocolLimit: 10,
  /** Kontaktní e-mail (doplní se, až bude doména). */
  contactEmail: "info@example.com",
  /** Odhad ušetřeného času na jeden protokol v minutách (přehled). [OVĚŘIT] */
  minutesSavedPerProtocol: 40,
  locale: "cs-CZ",
  currency: "CZK",
} as const;

/** Veřejná adresa aplikace (pro odkazy v e-mailech, přesměrování po přihlášení). */
export function siteUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
  ).replace(/\/$/, "");
}
