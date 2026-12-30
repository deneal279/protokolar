import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { APP, siteUrl } from "@/config/app";
import { REMINDERS } from "@/config/reminders";
import { accessState, loadCredits, type Organization } from "@/lib/access";
import { hasFeature } from "@/lib/features";
import { sendEmail, textToHtml, fillTemplate } from "@/lib/email/send";
import { address } from "@/lib/format";
import { formatDate } from "@/lib/utils";
import { TEMPLATES, type TemplateSlug } from "@/templates/registry";
import { unsubscribeToken } from "./token";

type Row = {
  id: string;
  org_id: string;
  protocol_id: string | null;
  client_id: string | null;
  site_id: string | null;
  template: string;
  due_date: string;
  recipient: "client" | "technician";
  clients: { name: string; email: string | null; reminders_opt_out: boolean } | null;
  sites: { name: string; street: string | null; city: string | null; zip: string | null } | null;
  protocols: { number: string | null; inspection_date: string; technician_id: string | null } | null;
};

export type ReminderReport = { clientSent: number; technicianDigests: number; skipped: number; failed: number };

/** Dnešní datum v Praze (YYYY-MM-DD). */
export function pragueToday(now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Prague" }).format(now);
}

const oborName = (slug: string) => TEMPLATES[slug as TemplateSlug]?.name ?? slug;

/**
 * Odešle připomínky, které jsou na řadě. Běží jednou denně (Vercel Cron).
 * Každou připomínku si nejdřív „zabere“ (pending → sent), takže ani souběžný běh nepošle e-mail dvakrát.
 */
export async function processDueReminders(admin: SupabaseClient, today = pragueToday()): Promise<ReminderReport> {
  const report: ReminderReport = { clientSent: 0, technicianDigests: 0, skipped: 0, failed: 0 };

  // Příliš staré připomínky už neposílat
  const stale = new Date(today);
  stale.setDate(stale.getDate() - REMINDERS.staleAfterDays);
  await admin.from("reminders").update({ status: "canceled" }).eq("status", "pending").lt("due_date", stale.toISOString().slice(0, 10));

  const { data: due } = await admin
    .from("reminders")
    .select("id")
    .eq("status", "pending")
    .lte("remind_at", today)
    .order("remind_at")
    .limit(REMINDERS.batchSize);
  if (!due?.length) return report;

  const { data: claimed } = await admin
    .from("reminders")
    .update({ status: "sent", sent_at: new Date().toISOString() })
    .in("id", due.map((d) => d.id))
    .eq("status", "pending")
    .select(
      "id, org_id, protocol_id, client_id, site_id, template, due_date, recipient, clients(name, email, reminders_opt_out), sites(name, street, city, zip), protocols(number, inspection_date, technician_id)",
    );
  const rows = (claimed ?? []) as unknown as Row[];

  const byOrg = new Map<string, Row[]>();
  for (const r of rows) byOrg.set(r.org_id, [...(byOrg.get(r.org_id) ?? []), r]);

  for (const [orgId, list] of byOrg) {
    const { data: org } = await admin.from("organizations").select("*").eq("id", orgId).maybeSingle<Organization>();
    if (!org) continue;
    const access = accessState(org, await loadCredits(admin, orgId));
    const settings = org.email_settings ?? {};
    const clientOn = hasFeature(org, access.canCreate, "clientReminders") && settings["reminders.client"] !== "off";
    const clientSentRows: Row[] = [];

    for (const r of list.filter((x) => x.recipient === "client")) {
      const email = r.clients?.email;
      if (!clientOn || !email || r.clients?.reminders_opt_out || !r.client_id) {
        await admin.from("reminders").update({ status: "canceled" }).eq("id", r.id);
        report.skipped++;
        continue;
      }
      const vars = {
        obor: oborName(r.template),
        objekt: [r.sites?.name, address(r.sites)].filter(Boolean).join(", "),
        termin: formatDate(r.due_date),
        posledni: r.protocols ? formatDate(r.protocols.inspection_date) : "–",
        cislo: r.protocols?.number ?? "–",
        firma: org.name,
        telefon_text: org.phone ? ` nebo na telefonu ${org.phone}` : "",
      };
      const unsub = `${siteUrl()}/pripominky/odhlasit?c=${r.client_id}&t=${unsubscribeToken(r.client_id)}`;
      const body = fillTemplate(settings["reminders.body"] || REMINDERS.clientBody, vars);
      try {
        await sendEmail({
          to: [email],
          subject: fillTemplate(REMINDERS.clientSubject, vars),
          text: `${body}\n\n---\nPřipomínky už nechcete dostávat? ${unsub}`,
          html: textToHtml(body, ` <a href="${unsub}" style="color:#556070">Nechci dostávat připomínky</a>`),
          replyTo: org.email,
          fromName: org.name,
          headers: { "List-Unsubscribe": `<${unsub}>` },
        });
        clientSentRows.push(r);
        report.clientSent++;
      } catch {
        // zkusíme zítra znovu
        await admin.from("reminders").update({ status: "pending", sent_at: null }).eq("id", r.id);
        report.failed++;
      }
    }

    // Souhrn pro firmu: blížící se termíny + komu jsme dnes poslali připomínku
    const techRows = list.filter((x) => x.recipient === "technician");
    if (!techRows.length && !clientSentRows.length) continue;
    const { data: members } = await admin.from("memberships").select("user_id, role").eq("org_id", orgId);
    const wanted = new Set(
      (members ?? [])
        .filter((m) => m.role === "owner" || techRows.some((t) => t.protocols?.technician_id === m.user_id))
        .map((m) => m.user_id as string),
    );
    const { data: profiles } = await admin.from("profiles").select("id, email").in("id", [...wanted]);
    const to = [...new Set((profiles ?? []).map((p) => p.email).filter(Boolean) as string[])];
    if (!to.length) continue;

    const line = (r: Row) => `• ${formatDate(r.due_date)} – ${r.clients?.name ?? "?"}, ${r.sites?.name ?? ""} (${oborName(r.template)})`;
    const parts = [`Dobrý den,\n\npřehled připomínek z aplikace ${APP.name}.`];
    if (techRows.length) parts.push(`Blíží se termín další kontroly:\n${techRows.map(line).join("\n")}`);
    if (clientSentRows.length) parts.push(`Zákazníkům jsme dnes poslali připomínku:\n${clientSentRows.map(line).join("\n")}`);
    parts.push(`Naplánovat návštěvy: ${siteUrl()}/app/zakazky`);
    try {
      await sendEmail({
        to,
        subject: `Blížící se kontroly (${new Set([...techRows, ...clientSentRows].map(line)).size}) – ${APP.name}`,
        text: parts.join("\n\n"),
        html: textToHtml(parts.join("\n\n")),
      });
      report.technicianDigests++;
    } catch (e) {
      console.error("[souhrn pro firmu]", e);
      if (techRows.length) await admin.from("reminders").update({ status: "pending", sent_at: null }).in("id", techRows.map((r) => r.id));
      report.failed++;
    }
  }
  return report;
}
