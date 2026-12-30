import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { Resend } from "resend";
import Stripe from "stripe";
import { AI } from "@/config/ai";
import { APP } from "@/config/app";
import { OPERATOR } from "@/config/legal";
import { operatorEmails } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/server";

export type Check = { label: string; status: "ok" | "warn" | "fail"; detail: string; fix?: string };
export type CheckGroup = { title: string; checks: Check[] };

const env = (k: string) => (process.env[k] ?? "").trim();
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 200);
const ok = (label: string, detail: string): Check => ({ label, status: "ok", detail });
const warn = (label: string, detail: string, fix?: string): Check => ({ label, status: "warn", detail, fix });
const fail = (label: string, detail: string, fix?: string): Check => ({ label, status: "fail", detail, fix });

async function supabaseChecks(): Promise<Check[]> {
  if (!env("SUPABASE_SERVICE_ROLE_KEY"))
    return [fail("Tajný klíč Supabase", "Chybí SUPABASE_SERVICE_ROLE_KEY.", "Supabase → Project Settings → API → service_role → Vercel proměnná.")];
  const out: Check[] = [];
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("organizations").select("id", { head: true, count: "exact" });
    if (error) return [fail("Tajný klíč Supabase", error.message, "Zkontrolujte, že jste zkopírovali klíč service_role ze stejného projektu.")];
    out.push(ok("Tajný klíč Supabase", "Funguje."));
    // Poslední migrace = tabulka app_errors (0006)
    const m4 = await admin.from("clients").select("reminders_opt_out").limit(1);
    const m5 = await admin.from("app_errors").select("key").limit(1);
    out.push(
      !m4.error && !m5.error
        ? ok("Databáze", "Všechny tabulky jsou založené.")
        : fail("Databáze", "Chybí část tabulek (migrace).", "Supabase → SQL Editor → vložte supabase/setup.sql (nový projekt) nebo chybějící migrace."),
    );
    const { data: bucket } = await admin.storage.getBucket("files");
    out.push(bucket ? ok("Úložiště souborů", "Složka „files“ existuje.") : fail("Úložiště souborů", "Chybí složka „files“.", "Spusťte migraci 0002 (je i v setup.sql)."));
  } catch (e) {
    out.push(fail("Supabase", msg(e)));
  }
  return out;
}

async function aiCheck(): Promise<Check> {
  if (!env("ANTHROPIC_API_KEY")) return fail("Claude (AI)", "Chybí ANTHROPIC_API_KEY – AI nevyplňuje, vše jde ručně.", "console.anthropic.com → API Keys → Vercel proměnná.");
  try {
    await new Anthropic({ timeout: 10_000, maxRetries: 0 }).models.retrieve(AI.model);
    return ok("Claude (AI)", `Klíč funguje, model ${AI.model} je dostupný.`);
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return fail("Claude (AI)", "Neplatný klíč.", "Vytvořte nový klíč a vložte ho do Vercelu.");
    if (e instanceof Anthropic.NotFoundError) return fail("Claude (AI)", `Model ${AI.model} není pro váš účet dostupný.`, "Smažte proměnnou AI_MODEL, nebo ji opravte.");
    return warn("Claude (AI)", `Nepodařilo se ověřit: ${msg(e)}`);
  }
}

async function emailCheck(): Promise<Check[]> {
  const key = env("RESEND_API_KEY");
  if (!key) return [fail("E-maily (Resend)", "Chybí RESEND_API_KEY – protokoly, pozvánky ani připomínky neodejdou.", "resend.com → API Keys → Vercel proměnná.")];
  const from = env("EMAIL_FROM");
  const domain = (from.match(/<(.+)>/)?.[1] ?? from).split("@")[1]?.toLowerCase() ?? "";
  if (!domain || domain === "resend.dev")
    return [warn("E-maily (Resend)", "Klíč je zadaný, ale odesílá se z testovací adresy – e-maily dojdou jen vám, ne zákazníkům.", "Resend → Domains → přidat vlastní doménu, pak EMAIL_FROM např. „Protokoly <protokoly@vase-domena.cz>“.")];
  try {
    const { data, error } = await new Resend(key).domains.list();
    if (error) {
      if (/restricted/i.test(error.message)) return [ok("E-maily (Resend)", `Klíč je jen pro odesílání (bezpečnější). Doménu ${domain} zkontrolujte v Resendu ručně.`)];
      return [fail("E-maily (Resend)", error.message, "Zkontrolujte klíč v Resendu.")];
    }
    const d = data?.data.find((x) => x.name.toLowerCase() === domain);
    if (!d) return [fail("E-maily (Resend)", `Doména ${domain} v Resendu není.`, "Resend → Domains → Add domain a nastavte DNS záznamy u správce domény.")];
    return d.status === "verified"
      ? [ok("E-maily (Resend)", `Doména ${domain} je ověřená.`)]
      : [warn("E-maily (Resend)", `Doména ${domain} čeká na ověření (stav: ${d.status}).`, "U správce domény doplňte DNS záznamy z Resendu, ověření trvá až pár hodin.")];
  } catch (e) {
    return [warn("E-maily (Resend)", `Nepodařilo se ověřit: ${msg(e)}`)];
  }
}

async function stripeChecks(): Promise<Check[]> {
  const key = env("STRIPE_SECRET_KEY");
  if (!key) return [fail("Platby (Stripe)", "Chybí STRIPE_SECRET_KEY – nejde zaplatit tarif.", "stripe.com → Developers → API keys → Secret key.")];
  const out: Check[] = [];
  try {
    await new Stripe(key).balance.retrieve();
    out.push(
      key.startsWith("sk_live_") || key.startsWith("rk_live_")
        ? ok("Platby (Stripe)", "Ostrý režim – platby jsou skutečné.")
        : warn("Platby (Stripe)", "Zkušební režim – platí se jen testovací kartou 4242 4242 4242 4242.", "Až budete chtít skutečné peníze: ve Stripe dokončete ověření a vložte ostrý klíč sk_live_…"),
    );
  } catch (e) {
    out.push(fail("Platby (Stripe)", `Klíč nefunguje: ${msg(e)}`));
  }
  out.push(
    env("STRIPE_WEBHOOK_SECRET").startsWith("whsec_")
      ? ok("Stripe webhook", "Tajný klíč webhooku je zadaný.")
      : fail("Stripe webhook", "Chybí STRIPE_WEBHOOK_SECRET – po zaplacení by se tarif nezapnul.", "Stripe → Developers → Webhooks → endpoint /api/stripe/webhook → Signing secret."),
  );
  return out;
}

/** Pravidelné úlohy a chyby za poslední týden. */
async function runtimeChecks(): Promise<Check[]> {
  if (!env("SUPABASE_SERVICE_ROLE_KEY")) return [];
  const when = (d: string) => new Date(d).toLocaleString("cs-CZ", { timeZone: "Europe/Prague", dateStyle: "short", timeStyle: "short" });
  const out: Check[] = [
    operatorEmails().length
      ? ok("Upozornění na chyby", `Chodí na ${operatorEmails().join(", ")}.`)
      : fail("Upozornění na chyby", "Není kam je posílat.", "Vyplňte ADMIN_EMAILS ve Vercelu."),
  ];
  try {
    const admin = createAdminClient();
    const { data: job } = await admin.from("job_runs").select("last_ok_at").eq("job", "reminders").maybeSingle();
    const age = job?.last_ok_at ? Date.now() - new Date(job.last_ok_at).getTime() : null;
    out.push(
      age === null
        ? warn("Denní úlohy", "Ještě neproběhly – poprvé se spustí zítra ráno.")
        : age < 26 * 3600_000
          ? ok("Denní úlohy", `Naposledy proběhly ${when(job!.last_ok_at!)}.`)
          : fail("Denní úlohy", `Naposledy proběhly ${when(job!.last_ok_at!)} – připomínky se neposílají.`, "Vercel → Settings → Cron Jobs → zkontrolujte /api/cron/reminders."),
    );
    const { data: errors } = await admin.from("app_errors").select("source, message, count, last_at").gte("last_at", new Date(Date.now() - 7 * 86_400_000).toISOString()).order("last_at", { ascending: false }).limit(20);
    if (!errors?.length) out.push(ok("Chyby za týden", "Žádné."));
    else for (const e of errors) out.push(warn(e.source, `${e.message} (${e.count}×, naposledy ${when(e.last_at)})`, "Pošlete mi tento text."));
  } catch (e) {
    out.push(warn("Chyby", `Nepodařilo se načíst: ${msg(e)}`));
  }
  return out;
}

function basicChecks(): Check[] {
  const site = env("NEXT_PUBLIC_SITE_URL");
  const cron = env("CRON_SECRET");
  return [
    site.startsWith("https://") && !site.includes("localhost")
      ? ok("Adresa aplikace", site)
      : fail("Adresa aplikace", `NEXT_PUBLIC_SITE_URL = „${site || "nevyplněno"}“ – odkazy v e-mailech by nefungovaly.`, "Vložte adresu z Vercelu (https://…) a dejte Redeploy."),
    cron.length >= 32
      ? ok("Připomínky (denní spouštění)", "CRON_SECRET je nastavený.")
      : fail("Připomínky (denní spouštění)", "Chybí CRON_SECRET (nebo je kratší než 32 znaků) – připomínky se neposílají.", "Vygenerujte dlouhý náhodný text a vložte ho do Vercelu."),
  ];
}

function contentChecks(): Check[] {
  const missing = Object.values(OPERATOR).some((v) => typeof v === "string" && v.includes("[DOPLNIT"));
  return [
    missing
      ? fail("Údaje provozovatele", "V obchodních podmínkách chybí vaše jméno, IČO a adresa.", "Pošlete mi je – doplním do src/config/legal.ts.")
      : ok("Údaje provozovatele", "Vyplněno."),
    APP.contactEmail.endsWith("example.com")
      ? fail("Kontaktní e-mail", `Na webu je zástupný ${APP.contactEmail}.`, "Pošlete mi skutečný kontaktní e-mail.")
      : ok("Kontaktní e-mail", APP.contactEmail),
  ];
}

/** Kontrola, že jsou všechny služby správně zapojené (pro provozovatele). */
export async function runHealthChecks(): Promise<CheckGroup[]> {
  const [db, ai, mail, pay, run] = await Promise.all([supabaseChecks(), aiCheck(), emailCheck(), stripeChecks(), runtimeChecks()]);
  return [
    { title: "Základ", checks: [...basicChecks(), ...db] },
    { title: "Služby", checks: [ai, ...mail, ...pay] },
    { title: "Provoz", checks: run },
    { title: "Před zveřejněním", checks: contentChecks() },
  ];
}
