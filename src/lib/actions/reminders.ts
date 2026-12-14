"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAppContext } from "@/lib/session";

/** Uložení nastavení připomínek (jen majitel). Ukládá se do organizations.email_settings. */
export async function saveReminderSettingsAction(fd: FormData) {
  const { supabase, org, role } = await getAppContext();
  if (role !== "owner") redirect("/app/nastaveni/pripominky?chyba=role");
  const current = org.email_settings ?? {};
  const body = String(fd.get("body") ?? "").trim().slice(0, 3000);
  const next: Record<string, string> = { ...current, "reminders.client": fd.get("client") === "on" ? "on" : "off" };
  if (body) next["reminders.body"] = body;
  else delete next["reminders.body"];
  const { error } = await supabase.from("organizations").update({ email_settings: next }).eq("id", org.id);
  if (error) redirect("/app/nastaveni/pripominky?chyba=ulozeni");
  revalidatePath("/app/nastaveni/pripominky");
  redirect("/app/nastaveni/pripominky?ulozeno=1");
}
