import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ProtocolPdf, type PdfImage } from "./protocol-pdf";
import { getTemplate } from "@/templates";
import type { Protocol, ProtocolItem, ProtocolSnapshot } from "@/lib/protocol/types";

export async function loadImage(supabase: SupabaseClient, path: string | null | undefined): Promise<PdfImage | null> {
  if (!path) return null;
  const { data } = await supabase.storage.from("files").download(path);
  if (!data) return null;
  const buf = Buffer.from(await data.arrayBuffer());
  const isPng = buf[0] === 0x89 && buf[1] === 0x50;
  return { data: buf, format: isPng ? "png" : "jpg" };
}

/** Sestaví PDF protokolu. Pro rozpracovaný protokol (náhled) použije aktuální údaje. */
export async function renderProtocolPdf(
  supabase: SupabaseClient,
  protocol: Protocol,
  opts: { snapshot: ProtocolSnapshot; draft?: boolean },
) {
  const tpl = getTemplate(protocol.template);
  if (!tpl) throw new Error("Neznámá šablona");
  const [{ data: items }, { data: photos }] = await Promise.all([
    supabase.from("protocol_items").select("*").eq("protocol_id", protocol.id).order("position"),
    supabase.from("photos").select("id, item_id, path, caption, kind").eq("protocol_id", protocol.id).order("created_at"),
  ]);
  const snap = opts.snapshot;
  // Do přílohy dáváme fotky závad a obecné fotky (ne fotky štítků).
  const photoRows = (photos ?? []).filter((p) => p.kind !== "label").slice(0, 30);
  const [logo, sigImages, photoImages] = await Promise.all([
    loadImage(supabase, snap.company.logo_path),
    Promise.all(snap.signatures.map((s) => loadImage(supabase, s.path))),
    Promise.all(photoRows.map((p) => loadImage(supabase, p.path))),
  ]);

  return renderToBuffer(
    ProtocolPdf({
      tpl,
      number: protocol.number,
      version: protocol.version,
      inspectionDate: protocol.inspection_date,
      nextDueDate: protocol.next_due_date,
      data: protocol.data,
      items: (items ?? []) as ProtocolItem[],
      snapshot: snap,
      customerAbsent: protocol.customer_absent,
      customerAbsentNote: protocol.customer_absent_note,
      logo,
      signatures: snap.signatures.map((s, i) => ({ role: s.role, name: s.name, image: sigImages[i], signedAt: s.signed_at })),
      photos: photoRows
        .map((p, i) => ({ itemId: p.item_id, caption: p.caption, image: photoImages[i]! }))
        .filter((p) => p.image),
      draft: opts.draft,
    }),
  );
}

/** Aktuální údaje firmy, technika, klienta a objektu (pro náhled a pro zamražení při podpisu). */
export async function buildSnapshot(supabase: SupabaseClient, protocol: Protocol): Promise<ProtocolSnapshot> {
  const [{ data: org }, { data: tech }, { data: client }, { data: site }, { data: sigs }] = await Promise.all([
    supabase.from("organizations").select("*").eq("id", protocol.org_id).single(),
    protocol.technician_id
      ? supabase.from("profiles").select("full_name, email, phone, certificate_number, certificates").eq("id", protocol.technician_id).maybeSingle()
      : Promise.resolve({ data: null }),
    protocol.client_id ? supabase.from("clients").select("*").eq("id", protocol.client_id).maybeSingle() : Promise.resolve({ data: null }),
    protocol.site_id ? supabase.from("sites").select("name, street, city, zip").eq("id", protocol.site_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("signatures").select("role, name, path, signed_at").eq("protocol_id", protocol.id),
  ]);
  const pdf = (org?.pdf_settings ?? {}) as { color?: string; footer?: string };
  const certs = (tech?.certificates ?? {}) as Record<string, string>;
  return {
    company: {
      name: org?.name ?? "",
      ico: org?.ico,
      dic: org?.dic,
      street: org?.street,
      city: org?.city,
      zip: org?.zip,
      email: org?.email,
      phone: org?.phone,
      web: org?.web,
      logo_path: org?.logo_path,
      pdf_color: pdf.color ?? null,
      pdf_footer: pdf.footer ?? null,
    },
    technician: {
      name: tech?.full_name || tech?.email || "",
      certificate: certs[protocol.template] || tech?.certificate_number || null,
      email: tech?.email,
      phone: tech?.phone,
    },
    client: client
      ? {
          name: client.name,
          ico: client.ico,
          dic: client.dic,
          street: client.street,
          city: client.city,
          zip: client.zip,
          email: client.email,
          phone: client.phone,
          contact_person: client.contact_person,
        }
      : null,
    site: site ?? null,
    signatures: ((sigs ?? []) as ProtocolSnapshot["signatures"]).filter((s) => s.role === "technician" || s.role === "customer"),
  };
}

/** Ukázkové PDF s údaji a vzhledem firmy (Nastavení → Vzhled PDF). */
export async function renderSamplePdf(supabase: SupabaseClient, org: { name: string; ico?: string | null; dic?: string | null; street?: string | null; city?: string | null; zip?: string | null; phone?: string | null; email?: string | null; web?: string | null; logo_path?: string | null; pdf_settings?: unknown }, slug: string) {
  const { SAMPLES } = await import("@/lib/demo/samples");
  const { demoSnapshot } = await import("@/lib/demo/data");
  const tpl = getTemplate(slug) ?? getTemplate("hasicske-pristroje")!;
  const sample = SAMPLES[tpl.meta.slug];
  const pdf = (org.pdf_settings ?? {}) as { color?: string; footer?: string };
  const snap = demoSnapshot();
  snap.company = { name: org.name, ico: org.ico, dic: org.dic, street: org.street, city: org.city, zip: org.zip, phone: org.phone, email: org.email, web: org.web, logo_path: org.logo_path, pdf_color: pdf.color ?? null, pdf_footer: pdf.footer ?? null };
  const logo = await loadImage(supabase, org.logo_path);
  return renderToBuffer(
    ProtocolPdf({
      tpl,
      number: "UKÁZKA",
      version: 1,
      inspectionDate: new Date().toISOString().slice(0, 10),
      nextDueDate: sample.nextDue,
      data: sample.data,
      items: sample.items.map((it, i) => ({ ...it, id: `demo-${i}` })) as ProtocolItem[],
      snapshot: { ...snap, client: { ...snap.client, ...sample.client }, site: sample.site },
      customerAbsent: false,
      customerAbsentNote: null,
      logo,
      signatures: [],
      photos: [],
      draft: true,
    }),
  );
}
