import { createAdminClient } from "@/lib/supabase/server";
import { recordJobRun, reportError } from "@/lib/errors";
import { processDueReminders } from "@/lib/reminders/process";
import { processRetention } from "@/lib/retention";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Denní úlohy (Vercel Cron, vercel.json): připomínky a mazání starých dat. Chráněno tajným klíčem CRON_SECRET. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Neoprávněný přístup", { status: 401 });
  }
  const admin = createAdminClient();
  const out: Record<string, unknown> = {};
  let failed = false;
  // Každá úloha zvlášť, aby chyba jedné nezastavila druhou
  for (const [job, label, run] of [
    ["reminders", "Připomínky", () => processDueReminders(admin)],
    ["retention", "Mazání starých dat", () => processRetention(admin)],
  ] as const) {
    try {
      const report = await run();
      out[job] = report;
      await recordJobRun(job, report);
      if (report.failed) await reportError(label, `Nepodařilo se zpracovat: ${report.failed}. Zítra se to zkusí znovu.`);
    } catch (e) {
      failed = true;
      out[job] = { error: true };
      await reportError(label, e);
    }
  }
  return Response.json(out, { status: failed ? 500 : 200 });
}
