import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { APP, siteUrl } from "@/config/app";
import { RETENTION } from "@/config/retention";
import { accessState, type Organization } from "@/lib/access";
import { deleteOrganization } from "@/lib/account";
import { addMonths, pragueDate } from "@/lib/datetime";
import { sendEmail, textToHtml } from "@/lib/email/send";
import { formatDate } from "@/lib/utils";

const DAY = 86_400_000;

/** Kdy firma naposledy měla nárok službu používat (konec zkušební doby, předplatného nebo kreditů). */
export function lastEntitledAt(org: Pick<Organization, "trial_ends_at" | "current_period_end">, creditExpiry: string | null) {
  return Math.max(...[org.trial_ends_at, org.current_period_end, creditExpiry].filter(Boolean).map((d) => new Date(d!).getTime()));
}

/**
 * Firmy bez předplatného: měsíc předem upozornit, po 24 měsících smazat.
 * Smaže se jen firma, které upozornění prokazatelně odešlo aspoň před 30 dny.
 */
export async function processRetention(admin: SupabaseClient, now = new Date()) {
  const report = { warned: 0, deleted: 0, failed: 0 };
  const warnFrom = new Date(new Date(addMonths(pragueDate(0, now), -RETENTION.months)).getTime() + RETENTION.warnDaysBefore * DAY);
  const { data, error } = await admin
    .from("organizations")
    .select("*")
    .lt("trial_ends_at", warnFrom.toISOString())
    .or(`current_period_end.is.null,current_period_end.lt.${warnFrom.toISOString()}`)
    .is("stripe_subscription_id", null)
    .order("trial_ends_at")
    .limit(1000);
  if (error) throw error;

  for (const org of (data ?? []) as (Organization & { deletion_warned_at: string | null })[]) {
    if (report.warned + report.deleted + report.failed >= RETENTION.batchSize) break;
    const { data: credits, error: cErr } = await admin.from("protocol_credits").select("expires_at, remaining").eq("org_id", org.id).order("expires_at", { ascending: false }).limit(1);
    if (cErr) throw cErr;
    const last = lastEntitledAt(org, credits?.[0]?.expires_at ?? null);
    if (last >= warnFrom.getTime() || accessState(org, 0).canCreate) continue;

    try {
      const warnedAt = org.deletion_warned_at ? new Date(org.deletion_warned_at).getTime() : 0;
      // Upozornění z minulého období (firma mezitím platila) neplatí
      if (warnedAt < last) {
        const { data: owners } = await admin.from("memberships").select("profiles(email)").eq("org_id", org.id).eq("role", "owner");
        const to = ((owners ?? []) as unknown as { profiles: { email: string | null } | null }[]).map((o) => o.profiles?.email).filter((e): e is string => !!e);
        if (!to.length) continue;
        const when = formatDate(new Date(now.getTime() + (RETENTION.warnDaysBefore + 1) * DAY));
        const text = `Dobrý den,\n\núčet firmy ${org.name} v aplikaci ${APP.name} je téměř ${RETENTION.months} měsíců bez předplatného. Podle obchodních podmínek jeho data (protokoly, fotky, klienty) po ${when} nevratně smažeme.\n\nProtokoly si můžete stáhnout tady: ${siteUrl()}/app/nastaveni/export\n\nPokud chcete účet zachovat, stačí zvolit tarif: ${siteUrl()}/app/nastaveni/predplatne`;
        await sendEmail({ to, subject: `Data firmy ${org.name} budou smazána`, text, html: textToHtml(text) });
        const { error: uErr } = await admin.from("organizations").update({ deletion_warned_at: now.toISOString() }).eq("id", org.id);
        if (uErr) throw uErr;
        report.warned++;
      } else if (now.getTime() - warnedAt > RETENTION.warnDaysBefore * DAY) {
        await deleteOrganization(admin, org.id);
        report.deleted++;
      }
    } catch (e) {
      console.error("[uchovávání dat]", e);
      report.failed++;
    }
  }
  return report;
}
