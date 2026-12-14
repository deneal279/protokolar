/**
 * Údaje o provozovateli pro obchodní podmínky a ochranu osobních údajů.
 * [OVĚŘIT] Doplní provozovatel. Právní texty před spuštěním nechte zkontrolovat právníkem.
 */
export const OPERATOR = {
  name: "[DOPLNIT jméno / název firmy]",
  ico: "[DOPLNIT IČO]",
  address: "[DOPLNIT adresu sídla]",
  register: "Fyzická osoba podnikající dle živnostenského zákona, zapsaná v živnostenském rejstříku.", // [OVĚŘIT]
  vatPayer: false,
  /** Datum účinnosti právních textů. */
  effectiveFrom: "1. 1. 2027", // [OVĚŘIT]
};

/** Zpracovatelé osobních údajů (subdodavatelé). [OVĚŘIT] smlouvy (DPA) a místa zpracování. */
export const PROCESSORS = [
  { name: "Supabase Inc.", purpose: "databáze, přihlášení a úložiště fotek", where: "EU (Frankfurt)" },
  { name: "Vercel Inc.", purpose: "provoz webové aplikace", where: "EU / USA (standardní smluvní doložky)" },
  { name: "Anthropic PBC", purpose: "AI návrhy textů a čtení štítků z fotek", where: "USA (standardní smluvní doložky)" },
  { name: "Resend Inc.", purpose: "odesílání e-mailů s protokoly", where: "USA (standardní smluvní doložky)" },
  { name: "Stripe Payments Europe Ltd.", purpose: "platby kartou a faktury", where: "EU (Irsko)" },
];
