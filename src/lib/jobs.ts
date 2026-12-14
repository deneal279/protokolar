import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type DueRow = {
  id: string;
  template: string;
  next_due_date: string;
  site_id: string;
  client_id: string | null;
  created_at: string;
  clients: { name: string } | null;
  sites: { name: string; city: string | null } | null;
};

export type JobRow = {
  id: string;
  template: string;
  scheduled_at: string;
  duration_minutes: number | null;
  status: "planned" | "done" | "canceled";
  note: string | null;
  site_id: string | null;
  client_notified_at: string | null;
  assigned_to: string | null;
  clients: { name: string; phone: string | null } | null;
  sites: { name: string; street: string | null; city: string | null; zip: string | null } | null;
};

export const JOB_SELECT =
  "id, template, scheduled_at, duration_minutes, status, note, site_id, client_notified_at, assigned_to, clients(name, phone), sites(name, street, city, zip)";

/**
 * Kontroly, které je potřeba naplánovat: poslední podepsaný protokol u objektu a oboru
 * s termínem do `until` (i propadlé), u kterého ještě není naplánovaná zakázka.
 */
export async function dueToPlan(supabase: SupabaseClient, until: string, limit = 50): Promise<DueRow[]> {
  const { data } = await supabase
    .from("protocols")
    .select("id, template, next_due_date, site_id, client_id, created_at, clients(name), sites(name, city)")
    .neq("status", "draft")
    .eq("is_demo", false)
    .not("site_id", "is", null)
    .not("next_due_date", "is", null)
    .lte("next_due_date", until)
    .order("next_due_date")
    .limit(200);
  const rows = (data ?? []) as unknown as DueRow[];
  if (!rows.length) return [];
  const siteIds = [...new Set(rows.map((r) => r.site_id))];
  const [{ data: newer }, { data: jobs }] = await Promise.all([
    supabase.from("protocols").select("site_id, template, created_at").neq("status", "draft").in("site_id", siteIds),
    supabase.from("jobs").select("site_id, template").eq("status", "planned").in("site_id", siteIds),
  ]);
  const key = (s: string | null, t: string) => `${s}|${t}`;
  const latest = new Map<string, string>();
  for (const p of newer ?? []) {
    const k = key(p.site_id, p.template);
    if (!latest.has(k) || latest.get(k)! < p.created_at) latest.set(k, p.created_at);
  }
  const planned = new Set((jobs ?? []).map((j) => key(j.site_id, j.template)));
  const seen = new Set<string>();
  return rows
    .filter((r) => {
      const k = key(r.site_id, r.template);
      if (seen.has(k) || planned.has(k) || latest.get(k) !== r.created_at) return false;
      seen.add(k);
      return true;
    })
    .slice(0, limit);
}
