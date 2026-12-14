import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MemberOption, SiteOption } from "@/components/jobs/job-form";

/** Objekty a technici pro formulář zakázky. */
export async function jobFormOptions(supabase: SupabaseClient, orgId: string) {
  const [{ data: sites }, { data: memberships }] = await Promise.all([
    supabase.from("sites").select("id, name, city, clients(name, email)").order("updated_at", { ascending: false }).limit(500),
    supabase.from("memberships").select("user_id").eq("org_id", orgId),
  ]);
  const ids = (memberships ?? []).map((m) => m.user_id as string);
  const { data: profiles } = ids.length ? await supabase.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
  const members: MemberOption[] = (profiles ?? []).map((p) => ({ id: p.id, name: p.full_name || p.email || "Technik" }));
  const list = ((sites ?? []) as unknown as SiteOption[]).sort((a, b) => (a.clients?.name ?? "").localeCompare(b.clients?.name ?? "", "cs"));
  return { sites: list, members };
}
