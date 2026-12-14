export function address(p: { street?: string | null; city?: string | null; zip?: string | null } | null | undefined) {
  if (!p) return "";
  return [p.street, [p.zip, p.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

/** Bezpečný text pro hledání v PostgREST (odstraní znaky, které rozbijí filtr). */
export function searchTerm(q: string) {
  return q.replace(/[%,()*\\]/g, " ").trim().slice(0, 80);
}
