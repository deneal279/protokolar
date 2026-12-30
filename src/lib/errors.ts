import "server-only";
import { APP, siteUrl } from "@/config/app";
import { sendEmail, textToHtml } from "@/lib/email/send";
import { createAdminClient } from "@/lib/supabase/server";

/** Z textu chyby odstraní e-maily a dlouhá čísla (do hlášení nepatří osobní údaje) a zkrátí ho. */
export function cleanMessage(e: unknown) {
  const raw = e instanceof Error ? `${e.name}: ${e.message}` : typeof e === "string" ? e : ((e as { message?: string })?.message ?? "Neznámá chyba");
  return raw.replace(/[^\s@<>"']+@[^\s@<>"']+/g, "[e-mail]").replace(/\d{6,}/g, "[číslo]").slice(0, 500);
}

export const operatorEmails = () => (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim()).filter(Boolean);

/**
 * Zapíše chybu (Nastavení → Stav služeb) a pošle provozovateli e-mail,
 * o stejné chybě nejvýš jednou za 6 hodin. Sama nikdy nespadne.
 */
export async function reportError(source: string, error: unknown) {
  const message = cleanMessage(error);
  console.error(`[${source}]`, error);
  try {
    const key = `${source}|${message.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, "#").replace(/\d+/g, "0")}`.slice(0, 300);
    const { data: notify } = await createAdminClient().rpc("log_app_error", { p_key: key, p_source: source, p_message: message });
    const to = operatorEmails();
    if (!notify || !to.length) return;
    const text = `Dobrý den,\n\nv aplikaci ${APP.name} nastala chyba.\n\nKde: ${source}\nCo: ${message}\n\nPřehled chyb: ${siteUrl()}/app/nastaveni/stav\n\nO stejné chybě pošleme další e-mail nejdřív za 6 hodin.`;
    await sendEmail({ to, subject: `Chyba v aplikaci: ${source}`, text, html: textToHtml(text) });
  } catch (e) {
    console.error("[hlášení chyb]", e);
  }
}

/** Zapíše úspěšný běh pravidelné úlohy (Stav služeb podle toho pozná, že úloha žije). */
export async function recordJobRun(job: string, report: object) {
  await createAdminClient().from("job_runs").upsert({ job, last_ok_at: new Date().toISOString(), report });
}
