import { createClient } from "@/lib/supabase/server";
import { buildIcs } from "@/lib/ics";
import { address } from "@/lib/format";
import { TEMPLATES, type TemplateSlug } from "@/templates/registry";

/** Stažení zakázky do kalendáře v telefonu (jen přihlášený člen firmy – RLS). */
export async function GET(_req: Request, ctx: RouteContext<"/api/zakazky/[id]/ics">) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const { data } = await supabase.from("jobs").select("id, template, scheduled_at, duration_minutes, note, clients(name, phone), sites(name, street, city, zip)").eq("id", id).maybeSingle();
  if (!data) return new Response("Nenalezeno", { status: 404 });
  const j = data as unknown as { id: string; template: string; scheduled_at: string; duration_minutes: number | null; note: string | null; clients: { name: string; phone: string | null } | null; sites: { name: string; street: string | null; city: string | null; zip: string | null } | null };
  const ics = buildIcs({
    uid: `job-${j.id}@protokolar`,
    start: j.scheduled_at,
    minutes: j.duration_minutes ?? 60,
    title: `${TEMPLATES[j.template as TemplateSlug]?.name ?? "Kontrola"} – ${j.clients?.name ?? ""}`,
    location: [j.sites?.name, address(j.sites)].filter(Boolean).join(", "),
    description: [j.clients?.phone ? `Tel. ${j.clients.phone}` : "", j.note ?? ""].filter(Boolean).join("\n"),
  });
  return new Response(ics, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="zakazka.ics"` },
  });
}
