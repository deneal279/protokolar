import { createAdminClient } from "@/lib/supabase/server";
import { processDueReminders } from "@/lib/reminders/process";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Spouští Vercel Cron jednou denně (vercel.json). Chráněno tajným klíčem CRON_SECRET. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Neoprávněný přístup", { status: 401 });
  }
  const report = await processDueReminders(createAdminClient());
  return Response.json(report);
}
