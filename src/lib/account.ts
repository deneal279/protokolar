import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Smaže všechny soubory ve složce úložiště (i v podsložkách). */
async function removeFolder(admin: SupabaseClient, prefix: string): Promise<void> {
  const bucket = admin.storage.from("files");
  for (;;) {
    const { data, error } = await bucket.list(prefix, { limit: 500 });
    if (error) throw error;
    if (!data?.length) return;
    const files = data.filter((f) => f.id).map((f) => `${prefix}/${f.name}`);
    for (const dir of data.filter((f) => !f.id)) await removeFolder(admin, `${prefix}/${dir.name}`);
    if (!files.length) return;
    const { error: e } = await bucket.remove(files);
    if (e) throw e;
  }
}

/** Nevratně smaže firmu: soubory, všechna data i uživatele, kteří nepatří do jiné firmy. */
export async function deleteOrganization(admin: SupabaseClient, orgId: string) {
  if (!/^[0-9a-f-]{36}$/.test(orgId)) throw new Error("Neplatné ID firmy.");
  const { data: members, error: mErr } = await admin.from("memberships").select("user_id").eq("org_id", orgId);
  if (mErr) throw mErr;
  await removeFolder(admin, orgId);
  const { error } = await admin.from("organizations").delete().eq("id", orgId);
  if (error) throw error;
  for (const { user_id } of members ?? []) {
    const { count, error: cErr } = await admin.from("memberships").select("org_id", { count: "exact", head: true }).eq("user_id", user_id);
    if (cErr) throw cErr;
    if (count === 0) {
      const { error: uErr } = await admin.auth.admin.deleteUser(user_id);
      if (uErr) throw uErr;
    }
  }
}
