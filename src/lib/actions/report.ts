"use server";

import { reportError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

/** Chyba v prohlížeči přihlášeného uživatele (volá chybová stránka). */
export async function reportClientErrorAction(message: string, path: string) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await reportError(`Prohlížeč ${String(path).split("?")[0].replace(/[0-9a-f-]{36}/g, "[id]").slice(0, 100)}`, String(message).slice(0, 500));
}
