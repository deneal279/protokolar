/** Práce s časem v pásmu Europe/Prague (server běží v UTC). */
const TZ = "Europe/Prague";

/** Datum + čas zadaný v Praze → ISO v UTC. */
export function pragueToUtcIso(date: string, time: string) {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  const offset = (t: number) => {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(t));
    const g = (k: string) => Number(parts.find((p) => p.type === k)!.value);
    return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute")) - t;
  };
  let t = wall - offset(wall);
  t = wall - offset(t);
  return new Date(t).toISOString();
}

/** ISO → { date: "YYYY-MM-DD", time: "HH:MM" } v Praze. */
export function pragueParts(iso: string | Date) {
  const s = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const [date, time] = s.split(" ");
  return { date, time };
}

/** Dnešní datum v Praze (YYYY-MM-DD), případně posunuté o dny. */
export function pragueDate(offsetDays = 0, now = new Date()) {
  const { date } = pragueParts(now);
  if (!offsetDays) return date;
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/** „pondělí 15. 12.“ */
export function dayLabel(date: string) {
  const today = pragueDate();
  if (date === today) return "Dnes";
  if (date === pragueDate(1)) return "Zítra";
  return new Intl.DateTimeFormat("cs-CZ", { weekday: "long", day: "numeric", month: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

/** Datum (YYYY-MM-DD) o daný počet měsíců později; 31. 1. + 1 měsíc = 28. 2. */
export function addMonths(date: string, months: number) {
  const [y, m, d] = date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}
