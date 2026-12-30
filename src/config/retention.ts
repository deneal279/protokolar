/**
 * Mazání dat firem bez předplatného. Musí odpovídat obchodním podmínkám, bod 5.
 */
export const RETENTION = {
  /** Kolik měsíců po konci posledního předplatného (nebo zkušební doby) se data smažou. */
  months: 24,
  /** Kolik dní předem na to majitele upozorníme. Bez odeslaného upozornění se nikdy nic nesmaže. */
  warnDaysBefore: 30,
  /** Nejvíc firem zpracovaných za jeden den. */
  batchSize: 20,
} as const;
