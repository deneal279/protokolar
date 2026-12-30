"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAppContext } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/server";
import { getTemplate } from "@/templates";
import { validateProtocol } from "@/lib/protocol/validate";
import { chargeAtSign } from "@/lib/limits";
import { buildSnapshot, renderProtocolPdf } from "@/lib/pdf/render";
import { reportError } from "@/lib/errors";
import { draftPdfPath, signedPdfPath } from "@/lib/pdf/paths";
import { EmailError, sendEmail, textToHtml } from "@/lib/email/send";
import type { Protocol, ProtocolItem } from "@/lib/protocol/types";

type Result = { ok: true; message?: string } | { ok: false; error: string; problems?: string[] };

/**
 * Podepsat a uzavřít protokol:
 * kontrola úplnosti → zapsání zařízení do evidence → zamražení údajů → PDF → stav „podepsaný“.
 */
export async function signProtocolAction(id: string): Promise<Result> {
  const { supabase, org, access } = await getAppContext();
  if (!access.canCreate) return { ok: false, error: "Účet je v režimu jen pro čtení. Vyberte prosím tarif." };

  // Načtení přes uživatelského klienta = ověření, že protokol patří do mé organizace (RLS)
  const { data: protocol } = await supabase.from("protocols").select("*").eq("id", id).single<Protocol>();
  if (!protocol) return { ok: false, error: "Protokol nenalezen." };
  if (protocol.status !== "draft") return { ok: true, message: "Protokol už je podepsaný." };
  const tpl = getTemplate(protocol.template);
  if (!tpl) return { ok: false, error: "Neznámá šablona." };

  const { data: items } = await supabase.from("protocol_items").select("*").eq("protocol_id", id).order("position");
  const problems = validateProtocol(tpl, protocol, (items ?? []) as ProtocolItem[]);
  const { data: sigs } = await supabase.from("signatures").select("role").eq("protocol_id", id);
  if (!sigs?.some((s) => s.role === "technician")) problems.push({ step: "sign", message: `Chybí podpis: ${tpl.parties.technician}.` });
  const absentOk = protocol.customer_absent && tpl.parties.customerAbsentAllowed;
  if (!absentOk && !sigs?.some((s) => s.role === "customer"))
    problems.push({ step: "sign", message: `Chybí podpis: ${tpl.parties.customer}.` });
  if (problems.length) return { ok: false, error: "Protokol ještě není kompletní.", problems: problems.map((p) => p.message) };

  // Platba: pokrytý tarifem / zkušební dobou, nebo odečíst zakoupený protokol
  const p2 = protocol as Protocol & { credit_id?: string | null; is_demo?: boolean | null };
  if (!p2.credit_id) {
    const charge = await chargeAtSign(supabase, org, access, p2);
    if (charge === "blocked")
      return { ok: false, error: "Tento protokol už není pokrytý tarifem. Dokupte prosím protokol nebo vyberte tarif (Nastavení → Předplatné)." };
    if (charge === "credit") {
      const { data: creditId } = await createAdminClient().rpc("consume_protocol_credit", { p_org: org.id, p_protocol: protocol.id });
      if (!creditId) return { ok: false, error: "Zakoupené protokoly jsou vyčerpané. Dokupte prosím další." };
    }
  }

  // Evidence zařízení u objektu (příště se předvyplní)
  if (tpl.equipment && protocol.site_id) {
    for (const it of (items ?? []) as ProtocolItem[]) {
      const { inventarni_cislo, umisteni, ...rest } = it.data as Record<string, unknown>;
      const row = {
        inventory_no: (inventarni_cislo as string) || null,
        location: (umisteni as string) || null,
        data: rest,
        position: it.position,
        active: it.result !== "retired",
      };
      if (it.equipment_id) {
        await supabase.from("equipment").update(row).eq("id", it.equipment_id);
      } else {
        const { data: eq } = await supabase
          .from("equipment")
          .insert({ ...row, org_id: org.id, site_id: protocol.site_id, template: protocol.template })
          .select("id")
          .single();
        if (eq) await supabase.from("protocol_items").update({ equipment_id: eq.id }).eq("id", it.id);
      }
    }
  }

  const snapshot = await buildSnapshot(supabase, protocol);
  const signedAt = new Date().toISOString();
  const pdf = await renderProtocolPdf(supabase, { ...protocol, signed_at: signedAt }, { snapshot });
  const pdfPath = signedPdfPath(org.id, protocol.id, protocol.version);
  const admin = createAdminClient();
  // Ukládá server – uživatelé podepsané PDF přepsat nemohou
  const { error: upErr } = await admin.storage
    .from("files")
    .upload(pdfPath, pdf, { contentType: "application/pdf", upsert: true });
  if (upErr) {
    await reportError("Uložení PDF při podpisu", upErr);
    return { ok: false, error: "PDF se nepodařilo uložit. Zkuste to prosím znovu." };
  }

  // Stav mění jen server (uživatel tento sloupec měnit nesmí)
  const { data: done, error } = await admin
    .from("protocols")
    .update({ status: "signed", signed_at: signedAt, snapshot, pdf_path: pdfPath })
    .eq("id", id)
    .eq("org_id", org.id)
    .eq("status", "draft")
    .select("id");
  if (error) {
    await reportError("Podpis protokolu", error);
    return { ok: false, error: "Podepsání se nepovedlo. Zkuste to prosím znovu." };
  }
  if (!done?.length) return { ok: true, message: "Protokol už je podepsaný." }; // souběžné druhé klepnutí
  await admin.storage.from("files").remove([draftPdfPath(org.id, id)]);

  // Starší připomínky ke stejnému objektu a oboru jsou vyřízené – kontrola právě proběhla.
  if (protocol.site_id && !p2.is_demo)
    await admin
      .from("reminders")
      .update({ status: "done" })
      .eq("org_id", org.id)
      .eq("site_id", protocol.site_id)
      .eq("template", protocol.template)
      .eq("status", "pending");
  // Zakázka, ze které protokol vznikl, je hotová.
  if (protocol.job_id) await supabase.from("jobs").update({ status: "done" }).eq("id", protocol.job_id);

  // Připomínky další kontroly (rozesílá denně /api/cron/reminders). Ukázka připomínky nemá.
  if (protocol.next_due_date && !p2.is_demo) {
    const due = new Date(protocol.next_due_date);
    const minus = (days: number) => {
      const d = new Date(due);
      d.setDate(d.getDate() - days);
      return d.toISOString().slice(0, 10);
    };
    if (protocol.previous_id)
      await admin.from("reminders").update({ status: "canceled" }).eq("protocol_id", protocol.previous_id).eq("status", "pending");
    await admin.from("reminders").insert([
      { org_id: org.id, protocol_id: id, client_id: protocol.client_id, site_id: protocol.site_id, template: protocol.template, due_date: protocol.next_due_date, remind_at: minus(tpl.nextDue.remindClientDaysBefore), recipient: "client" },
      { org_id: org.id, protocol_id: id, client_id: protocol.client_id, site_id: protocol.site_id, template: protocol.template, due_date: protocol.next_due_date, remind_at: minus(tpl.nextDue.remindTechnicianDaysBefore), recipient: "technician" },
    ]);
  }

  revalidatePath(`/app/protokoly/${id}`);
  revalidatePath("/app");
  return { ok: true };
}

const sendSchema = z.object({
  id: z.string().uuid(),
  to: z.string().min(3).max(500),
  subject: z.string().min(1).max(300),
  body: z.string().min(1).max(5000),
  copyToMe: z.boolean().optional(),
});

export async function sendProtocolAction(input: z.infer<typeof sendSchema>): Promise<Result> {
  const { supabase, org, user, profile } = await getAppContext();
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Zkontrolujte prosím e-mail a text zprávy." };
  const recipients = parsed.data.to
    .split(/[,;\s]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (!recipients.length || recipients.some((r) => !z.string().email().safeParse(r).success))
    return { ok: false, error: "Zkontrolujte prosím e-mailovou adresu." };
  if (recipients.length > 5) return { ok: false, error: "Najednou lze poslat nejvýše 5 adresátům." };

  const { data: protocol } = await supabase.from("protocols").select("*").eq("id", parsed.data.id).single<Protocol>();
  if (!protocol || protocol.status === "draft" || !protocol.pdf_path)
    return { ok: false, error: "Nejdřív je potřeba protokol podepsat." };
  const { data: file } = await supabase.storage.from("files").download(protocol.pdf_path);
  if (!file) return { ok: false, error: "PDF se nepodařilo načíst." };

  const to = parsed.data.copyToMe && user.email ? [...recipients, user.email] : recipients;
  try {
    await sendEmail({
      to,
      subject: parsed.data.subject,
      text: parsed.data.body,
      html: textToHtml(parsed.data.body),
      replyTo: org.email || profile.email || user.email,
      fromName: org.name,
      attachments: [{ filename: `protokol-${protocol.number.replace(/\W+/g, "-")}.pdf`, content: Buffer.from(await file.arrayBuffer()) }],
    });
  } catch (e) {
    return { ok: false, error: e instanceof EmailError ? e.message : "E-mail se nepodařilo odeslat. Zkuste to prosím znovu." };
  }

  await createAdminClient()
    .from("protocols")
    .update({ status: "sent", sent_at: new Date().toISOString(), sent_to: recipients.join(", ") })
    .eq("id", protocol.id)
    .eq("org_id", org.id);
  revalidatePath(`/app/protokoly/${protocol.id}`);
  return { ok: true, message: `Odesláno na ${recipients.join(", ")}.` };
}

