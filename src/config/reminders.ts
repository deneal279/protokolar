/**
 * Připomínky dalších kontrol. Kolik dní předem se posílají, je v šabloně oboru
 * (nextDue.remindClientDaysBefore / remindTechnicianDaysBefore).
 */
export const REMINDERS = {
  /** Připomínky starší než tolik dní po termínu se už neposílají (zrušení). */
  staleAfterDays: 30,
  /** Max. počet připomínek zpracovaných jedním během. */
  batchSize: 300,
  /** Text e-mailu zákazníkovi (firma ho může změnit v Nastavení → Připomínky). */
  clientSubject: "Blíží se termín další kontroly – {obor}",
  clientBody:
    "Dobrý den,\n\ndovolujeme si upozornit, že {termin} uplyne lhůta další kontroly: {obor} – {objekt}.\n" +
    "Poslední kontrola proběhla {posledni} (protokol č. {cislo}).\n\n" +
    "Termín návštěvy si můžete domluvit odpovědí na tento e-mail{telefon_text}.\n\nS pozdravem\n{firma}",
  /** Text e-mailu zákazníkovi s naplánovaným termínem návštěvy. */
  jobSubject: "Termín návštěvy: {obor} – {datum}",
  jobBody:
    "Dobrý den,\n\npotvrzujeme termín návštěvy: {obor} – {objekt}.\nKdy: {datum} v {cas}\n{poznamka}\n" +
    "Pokud vám termín nevyhovuje, odpovězte prosím na tento e-mail{telefon_text}.\n\nS pozdravem\n{firma}",
};
