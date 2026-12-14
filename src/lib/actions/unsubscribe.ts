"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyUnsubscribeToken } from "@/lib/reminders/token";

/** Odhlášení připomínek z odkazu v e-mailu (bez přihlášení, ověřeno podpisem odkazu). */
export async function unsubscribeRemindersAction(fd: FormData) {
  const c = String(fd.get("c") ?? "");
  const t = String(fd.get("t") ?? "");
  if (!/^[0-9a-f-]{36}$/.test(c) || !verifyUnsubscribeToken(c, t)) redirect("/pripominky/odhlasit?stav=chyba");
  const admin = createAdminClient();
  await admin.from("clients").update({ reminders_opt_out: true }).eq("id", c);
  await admin.from("reminders").update({ status: "canceled" }).eq("client_id", c).eq("recipient", "client").eq("status", "pending");
  redirect("/pripominky/odhlasit?stav=ok");
}
