"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAppContext } from "@/lib/session";
import { checkCanStartProtocol } from "@/lib/limits";
import { getTemplate } from "@/templates";
import { addMonths, pragueDate } from "@/lib/datetime";
import { createAdminClient } from "@/lib/supabase/server";
import { draftPdfPath } from "@/lib/pdf/paths";

/** Založí rozpracovaný protokol pro objekt a přesměruje do průvodce. */
export async function startProtocolAction(fd: FormData) {
  const { supabase, org, user, access } = await getAppContext();
  const template = String(fd.get("template") ?? "");
  const siteId = String(fd.get("site_id") ?? "");
  const tpl = getTemplate(template);
  if (!tpl) redirect("/app/novy?chyba=sablona");

  const check = await checkCanStartProtocol(supabase, org, access);
  if (!check.ok) redirect(`/app/nastaveni/predplatne?limit=1`);

  const { data: site } = await supabase.from("sites").select("id, client_id").eq("id", siteId).maybeSingle();
  if (!site) redirect("/app/novy?chyba=objekt");

  // Protokol ze zakázky (plánovač): ověřit, že zakázka patří k objektu
  const jobIdRaw = String(fd.get("job_id") ?? "");
  let jobId: string | null = null;
  if (jobIdRaw) {
    const { data: job } = await supabase.from("jobs").select("id, site_id").eq("id", jobIdRaw).maybeSingle();
    if (job && job.site_id === site.id) jobId = job.id;
    // Už rozpracovaný protokol k této zakázce? Otevřít ten.
    if (jobId) {
      const { data: existing } = await supabase.from("protocols").select("id").eq("job_id", jobId).eq("status", "draft").limit(1).maybeSingle();
      if (existing) redirect(`/app/protokoly/${existing.id}`);
    }
  }

  const { data: protocol, error } = await supabase
    .from("protocols")
    .insert({
      org_id: org.id,
      template,
      client_id: site.client_id,
      site_id: site.id,
      job_id: jobId,
      technician_id: user.id,
      created_by: user.id,
      inspection_date: pragueDate(),
      next_due_date: tpl.nextDue.months ? addMonths(pragueDate(), tpl.nextDue.months) : null,
    })
    .select("id")
    .single();
  if (error || !protocol) redirect("/app/novy?chyba=ulozeni");

  // Předvyplnit zařízení z evidence objektu (z minulé kontroly)
  if (tpl.equipment) {
    const { data: equipment } = await supabase
      .from("equipment")
      .select("id, inventory_no, location, data, position")
      .eq("site_id", site.id)
      .eq("template", template)
      .eq("active", true)
      .order("position");
    if (equipment?.length) {
      await supabase.from("protocol_items").insert(
        equipment.map((e, i) => ({
          org_id: org.id,
          protocol_id: protocol.id,
          equipment_id: e.id,
          position: i,
          data: { ...(e.data as object), inventarni_cislo: e.inventory_no, umisteni: e.location },
        })),
      );
    } else if (tpl.equipment.defaultItems?.length) {
      // Nový objekt: typické položky šablony (např. místnosti bytu)
      await supabase.from("protocol_items").insert(
        tpl.equipment.defaultItems.map((d, i) => ({ org_id: org.id, protocol_id: protocol.id, position: i, data: d })),
      );
    }
  }
  redirect(`/app/protokoly/${protocol.id}`);
}

/** Duplikovat jako nový (opakovaná kontrola stejného objektu – přístroje z minula, výsledky prázdné). */
export async function duplicateProtocolAction(fd: FormData) {
  const { supabase, org, user, access } = await getAppContext();
  const check = await checkCanStartProtocol(supabase, org, access);
  if (!check.ok) redirect("/app/nastaveni/predplatne?limit=1");
  const id = String(fd.get("id"));
  const { data: src } = await supabase.from("protocols").select("*").eq("id", id).single();
  if (!src) redirect("/app");
  const tpl = getTemplate(src.template);
  const { data: copy } = await supabase
    .from("protocols")
    .insert({
      org_id: org.id,
      template: src.template,
      client_id: src.client_id,
      site_id: src.site_id,
      technician_id: user.id,
      created_by: user.id,
      inspection_date: pragueDate(),
      next_due_date: tpl?.nextDue.months ? addMonths(pragueDate(), tpl.nextDue.months) : null,
    })
    .select("id")
    .single();
  if (!copy) redirect(`/app/protokoly/${id}`);
  await copyItems(supabase, org.id, id, copy.id, false);
  redirect(`/app/protokoly/${copy.id}`);
}

/** Oprava podepsaného protokolu = nová verze. Původní zůstává v archivu beze změny. */
export async function createRevisionAction(fd: FormData) {
  const { supabase, org, user, access } = await getAppContext();
  if (!access.canCreate) redirect("/app/nastaveni/predplatne");
  const id = String(fd.get("id"));
  const { data: src } = await supabase.from("protocols").select("*").eq("id", id).single();
  if (!src || src.status === "draft") redirect(`/app/protokoly/${id}`);
  const { data: copy } = await supabase
    .from("protocols")
    .insert({
      org_id: org.id,
      template: src.template,
      client_id: src.client_id,
      site_id: src.site_id,
      technician_id: user.id,
      created_by: user.id,
      data: src.data,
      ai_meta: src.ai_meta,
      inspection_date: src.inspection_date,
      next_due_date: src.next_due_date,
      previous_id: src.id,
      version: (src.version ?? 1) + 1,
    })
    .select("id")
    .single();
  if (!copy) redirect(`/app/protokoly/${id}`);
  await copyItems(supabase, org.id, id, copy.id, true);
  redirect(`/app/protokoly/${copy.id}`);
}

/** Zkopíruje položky do nového protokolu; u opravy (keepResults) i výsledky, závady a fotky. */
async function copyItems(
  supabase: Awaited<ReturnType<typeof getAppContext>>["supabase"],
  orgId: string,
  fromId: string,
  toId: string,
  keepResults: boolean,
) {
  const { data: items } = await supabase
    .from("protocol_items")
    .select("id, equipment_id, position, result, data, ai_meta, defects, note")
    .eq("protocol_id", fromId)
    .order("position");
  const keep = (items ?? []).filter((i) => keepResults || i.result !== "retired");
  const newId = new Map<string, string>(keep.map((i) => [i.id, crypto.randomUUID()]));
  if (keep.length) {
    const { error } = await supabase.from("protocol_items").insert(
      keep.map((i, idx) => ({
        id: newId.get(i.id),
        org_id: orgId,
        protocol_id: toId,
        equipment_id: i.equipment_id,
        position: idx,
        data: i.data,
        ai_meta: keepResults ? i.ai_meta : {},
        result: keepResults ? i.result : null,
        defects: keepResults ? i.defects : [],
        note: keepResults ? i.note : null,
      })),
    );
    if (error) throw error;
  }
  if (!keepResults) return;
  // Fotky: nová verze ukazuje na stejné soubory (původní protokol je má zamčené)
  const { data: photos } = await supabase.from("photos").select("item_id, path, caption, kind, width, height, created_by, created_at").eq("protocol_id", fromId);
  if (photos?.length) {
    const { error } = await supabase
      .from("photos")
      .insert(photos.map((f) => ({ ...f, org_id: orgId, protocol_id: toId, item_id: f.item_id ? (newId.get(f.item_id) ?? null) : null })));
    if (error) throw error;
  }
}

export async function deleteDraftAction(fd: FormData) {
  const { supabase, org } = await getAppContext();
  const id = String(fd.get("id"));
  const [{ data: photos }, { data: sigs }] = await Promise.all([
    supabase.from("photos").select("path").eq("protocol_id", id),
    supabase.from("signatures").select("path").eq("protocol_id", id),
  ]);
  const { data: gone } = await supabase.from("protocols").delete().eq("id", id).eq("status", "draft").select("id");
  if (gone?.length) {
    // Uklidit soubory; ty, které patří i podepsanému protokolu, úložiště samo nepustí
    const files = [...(photos ?? []), ...(sigs ?? [])].map((f) => f.path as string);
    if (files.length) await supabase.storage.from("files").remove(files);
    await createAdminClient().storage.from("files").remove([draftPdfPath(org.id, id)]);
  }
  revalidatePath("/app");
  redirect("/app");
}

// ---------------------------------------------------------------------
// Průběžné ukládání (volá průvodce na pozadí)
// ---------------------------------------------------------------------

const metaSchema = z.record(
  z.string(),
  z.object({ confidence: z.enum(["high", "low"]), source: z.string().nullable(), confirmed: z.boolean().optional() }),
);

const draftSchema = z.object({
  id: z.string().uuid(),
  data: z.record(z.string(), z.unknown()).optional(),
  ai_meta: metaSchema.optional(),
  // prázdné = uživatel datum právě přepisuje; na server se neposílá
  inspection_date: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).transform((v) => v || undefined).optional(),
  next_due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  customer_absent: z.boolean().optional(),
  customer_absent_note: z.string().max(5000).nullable().optional(),
});

export async function saveDraftAction(input: z.infer<typeof draftSchema>) {
  const { supabase } = await getAppContext();
  const parsed = draftSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Neplatná data." };
  const { id, ...patch } = parsed.data;
  const { data, error } = await supabase.from("protocols").update(patch).eq("id", id).eq("status", "draft").select("updated_at").maybeSingle();
  if (error || !data) return { ok: false, error: "Uložení se nepovedlo. Zkusím to znovu." };
  return { ok: true, updated_at: data.updated_at as string };
}

const defectSchema = z.object({
  code: z.string().max(50),
  label: z.string().max(500),
  description: z.string().max(20000),
  measure: z.string().max(20000),
  deadline: z.string().nullable().optional(),
  photoIds: z.array(z.string()).optional(),
});

const itemSchema = z.object({
  id: z.string().uuid(),
  protocol_id: z.string().uuid(),
  equipment_id: z.string().uuid().nullable().optional(),
  position: z.number().int().min(0).max(10000),
  result: z.enum(["ok", "defect", "retired", "missing"]).nullable(),
  data: z.record(z.string(), z.unknown()),
  ai_meta: metaSchema,
  defects: z.array(defectSchema).max(30),
  note: z.string().max(20000).nullable(),
});
export type ItemInput = z.infer<typeof itemSchema>;

export async function saveItemsAction(items: ItemInput[]) {
  const { supabase, org } = await getAppContext();
  const parsed = z.array(itemSchema).max(500).safeParse(items);
  if (!parsed.success) return { ok: false, error: "Neplatná data položek." };
  if (!parsed.data.length) return { ok: true };
  const { error } = await supabase
    .from("protocol_items")
    .upsert(parsed.data.map((i) => ({ ...i, org_id: org.id })), { onConflict: "id" });
  if (error) return { ok: false, error: "Položky se nepodařilo uložit. Zkusím to znovu." };
  return { ok: true };
}

export async function deleteItemAction(id: string) {
  const { supabase } = await getAppContext();
  const { error } = await supabase.from("protocol_items").delete().eq("id", id);
  return { ok: !error };
}

// ---------------------------------------------------------------------
// Fotky a podpisy (soubor nahraje prohlížeč přímo do úložiště)
// ---------------------------------------------------------------------

export async function addPhotoAction(input: {
  protocol_id: string;
  item_id?: string | null;
  path: string;
  kind?: string;
  width?: number;
  height?: number;
  caption?: string | null;
}) {
  const { supabase, org, user } = await getAppContext();
  if (!input.path.startsWith(`${org.id}/`)) return { ok: false as const, error: "Neplatná cesta." };
  const { data, error } = await supabase
    .from("photos")
    .insert({
      org_id: org.id,
      protocol_id: input.protocol_id,
      item_id: input.item_id ?? null,
      path: input.path,
      kind: input.kind ?? "general",
      width: input.width,
      height: input.height,
      caption: input.caption ?? null,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false as const, error: "Fotku se nepodařilo uložit." };
  return { ok: true as const, id: data.id as string };
}

export async function deletePhotoAction(id: string) {
  const { supabase } = await getAppContext();
  const { data } = await supabase.from("photos").delete().eq("id", id).select("path").maybeSingle();
  // Soubor může patřit i jiné verzi protokolu – pak ho nechat
  if (data?.path) {
    const { count } = await supabase.from("photos").select("id", { count: "exact", head: true }).eq("path", data.path);
    if (!count) await supabase.storage.from("files").remove([data.path]);
  }
  return { ok: !!data };
}

export async function updatePhotoCaptionAction(id: string, caption: string) {
  const { supabase } = await getAppContext();
  await supabase.from("photos").update({ caption: caption.slice(0, 300) }).eq("id", id);
  return { ok: true };
}

export async function saveSignatureAction(input: {
  protocol_id: string;
  role: "technician" | "customer";
  name: string | null;
  path: string;
}) {
  const { supabase, org } = await getAppContext();
  if (!input.path.startsWith(`${org.id}/`)) return { ok: false, error: "Neplatná cesta." };
  const { error } = await supabase.from("signatures").upsert(
    { org_id: org.id, protocol_id: input.protocol_id, role: input.role, name: input.name, path: input.path, signed_at: new Date().toISOString() },
    { onConflict: "protocol_id,role" },
  );
  return error ? { ok: false, error: "Podpis se nepodařilo uložit." } : { ok: true };
}

export async function removeSignatureAction(protocolId: string, role: "technician" | "customer") {
  const { supabase } = await getAppContext();
  const { error } = await supabase.from("signatures").delete().eq("protocol_id", protocolId).eq("role", role);
  return { ok: !error };
}
