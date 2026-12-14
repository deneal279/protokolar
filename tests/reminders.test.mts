// Test připomínek a práce s časem bez databáze: npm test
import { processDueReminders } from "@/lib/reminders/process";
import { pragueToUtcIso, pragueParts, pragueDate, dayLabel } from "@/lib/datetime";
import { buildIcs } from "@/lib/ics";
import assert from "node:assert/strict";

// --- čas ---
assert.equal(pragueToUtcIso("2026-07-01", "08:00"), "2026-07-01T06:00:00.000Z"); // letní čas
assert.equal(pragueToUtcIso("2026-12-15", "08:00"), "2026-12-15T07:00:00.000Z"); // zimní čas
assert.deepEqual(pragueParts("2026-12-15T07:30:00.000Z"), { date: "2026-12-15", time: "08:30" });
assert.equal(dayLabel(pragueDate()), "Dnes");
const ics = buildIcs({ uid: "x", start: "2026-12-15T07:00:00.000Z", minutes: 90, title: "Kotle, test; a", location: "Brno" });
assert.match(ics, /DTSTART:20261215T070000Z/); assert.match(ics, /DTEND:20261215T083000Z/); assert.match(ics, /SUMMARY:Kotle\\, test\; a/);

// --- falešná databáze ---
const calls: string[] = [];
const reminders = [
  { id: "r1", org_id: "o1", protocol_id: "p1", client_id: "11111111-1111-1111-1111-111111111111", site_id: "s1", template: "kotle", due_date: "2027-01-10", recipient: "client", clients: { name: "Pekárna", email: "k@x.cz", reminders_opt_out: false }, sites: { name: "Provozovna", street: "Hlavní 1", city: "Kuřim", zip: null }, protocols: { number: "2024-001", inspection_date: "2024-01-10", technician_id: "u1" } },
  { id: "r2", org_id: "o1", protocol_id: "p1", client_id: "c1", site_id: "s1", template: "kotle", due_date: "2027-01-10", recipient: "technician", clients: { name: "Pekárna", email: "k@x.cz", reminders_opt_out: false }, sites: { name: "Provozovna", street: null, city: null, zip: null }, protocols: { number: "2024-001", inspection_date: "2024-01-10", technician_id: "u1" } },
  { id: "r3", org_id: "o1", protocol_id: "p2", client_id: "c2", site_id: "s2", template: "kotle", due_date: "2027-01-12", recipient: "client", clients: { name: "Bez mailu", email: null, reminders_opt_out: false }, sites: null, protocols: null },
];
function q(table: string) {
  const st: { op: string; filters: string[]; payload?: unknown } = { op: "select", filters: [] };
  const b: Record<string, unknown> = {};
  const chain = (name: string) => (...a: unknown[]) => { st.filters.push(`${name}(${JSON.stringify(a)})`); return b; };
  for (const m of ["eq", "lt", "lte", "in", "order", "limit", "gte", "neq"]) b[m] = chain(m);
  b.select = () => { if (st.op === "select") st.op = "select"; else st.op += "+select"; return b; };
  b.update = (p: unknown) => { st.op = "update"; st.payload = p; return b; };
  b.maybeSingle = () => b;
  b.then = (res: (v: unknown) => void) => {
    calls.push(`${table}.${st.op} ${JSON.stringify(st.payload ?? "")} ${st.filters.join(" ")}`);
    let data: unknown = null;
    if (table === "reminders" && st.op === "select") data = reminders.map((r) => ({ id: r.id }));
    if (table === "reminders" && st.op === "update+select") data = reminders;
    if (table === "organizations") data = { id: "o1", name: "Revize Novák", phone: "777 111 222", email: "firma@x.cz", plan: "profi", subscription_status: "active", trial_ends_at: new Date().toISOString(), current_period_end: new Date(Date.now() + 9e8).toISOString(), past_due_since: null, email_settings: {} };
    if (table === "memberships") data = [{ user_id: "u1", role: "owner" }];
    if (table === "profiles") data = [{ id: "u1", email: "technik@x.cz" }];
    return Promise.resolve({ data, error: null }).then(res);
  };
  return b;
}
const admin = { from: q, rpc: async () => ({ data: 0 }) } as never;

// --- zachycení e-mailů (Resend volá fetch) ---
const sent: { to: string[]; subject: string; headers?: Record<string, string>; text: string }[] = [];
globalThis.fetch = (async (_u: string, init: { body: string }) => {
  sent.push(JSON.parse(init.body));
  return new Response(JSON.stringify({ id: "e1" }), { status: 200, headers: { "content-type": "application/json" } });
}) as never;
process.env.RESEND_API_KEY = "re_test";
process.env.CRON_SECRET = "tajne";

(async () => { const report = await processDueReminders(admin, "2026-12-14");
console.log(report);
for (const s of sent) console.log("→", s.to, "|", s.subject, "\n", s.text.slice(0, 400), "\n", s.headers);
assert.equal(report.clientSent, 1);
assert.equal(report.skipped, 1, "klient bez e-mailu přeskočen");
assert.equal(report.technicianDigests, 1);
assert.equal(sent.length, 2);
assert.ok(calls.some((c) => c.includes('reminders.update {"status":"canceled"}') && c.includes('"r3"')), "r3 zrušena");
console.log("TEST OK");
})();
