"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAppContext } from "@/lib/session";
import { hasFeature } from "@/lib/features";
import { pragueToUtcIso, pragueParts } from "@/lib/datetime";
import { buildIcs } from "@/lib/ics";
import { address } from "@/lib/format";
import { formatDate } from "@/lib/utils";
import { REMINDERS } from "@/config/reminders";
import { EmailError, fillTemplate, sendEmail, textToHtml } from "@/lib/email/send";
import { TEMPLATES, TEMPLATE_SLUGS, type TemplateSlug } from "@/templates/registry";

const jobSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  site_id: z.string().uuid({ message: "Vyberte prosím objekt." }),
  template: z.enum(TEMPLATE_SLUGS, { message: "Vyberte prosím obor." }),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Zadejte prosím datum."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Zadejte prosím čas."),
  duration: z.coerce.number().int().min(15).max(600).default(60),
  assigned_to: z.string().uuid().optional().or(z.literal("")),
  note: z.string().trim().max(1000).optional(),
});

type SiteForJob = { id: string; client_id: string; name: string; street: string | null; city: string | null; zip: string | null; clients: { name: string; email: string | null } | null };

/** Založení nebo úprava zakázky; volitelně e-mail zákazníkovi s termínem a pozvánkou do kalendáře. */
export async function saveJobAction(fd: FormData) {
  const { supabase, org, user, access, profile } = await getAppContext();
  if (!hasFeature(org, access.canCreate, "planner")) redirect("/app/zakazky?chyba=tarif");
  const parsed = jobSchema.safeParse(Object.fromEntries(fd));
  const back = fd.get("id") ? `/app/zakazky/${fd.get("id")}` : "/app/zakazky/nova";
  if (!parsed.success) redirect(`${back}?chyba=${encodeURIComponent(parsed.error.issues[0].message)}`);
  const v = parsed.data;

  const { data: site } = await supabase.from("sites").select("id, client_id, name, street, city, zip, clients(name, email)").eq("id", v.site_id).maybeSingle();
  if (!site) redirect(`${back}?chyba=${encodeURIComponent("Objekt nenalezen.")}`);
  const s = site as unknown as SiteForJob;

  const row = {
    org_id: org.id,
    client_id: s.client_id,
    site_id: s.id,
    template: v.template,
    scheduled_at: pragueToUtcIso(v.date, v.time),
    duration_minutes: v.duration,
    assigned_to: v.assigned_to || user.id,
    note: v.note || null,
  };
  let jobId = v.id || "";
  if (jobId) {
    const { error } = await supabase.from("jobs").update(row).eq("id", jobId);
    if (error) redirect(`${back}?chyba=${encodeURIComponent("Uložení se nepovedlo.")}`);
  } else {
    const { data, error } = await supabase.from("jobs").insert(row).select("id").single();
    if (error || !data) redirect(`${back}?chyba=${encodeURIComponent("Uložení se nepovedlo.")}`);
    jobId = data.id;
  }

  let email = "";
  if (fd.get("notify") === "on") {
    const to = s.clients?.email;
    if (!to) email = "chybi";
    else {
      const obor = TEMPLATES[v.template as TemplateSlug].name;
      const objekt = [s.name, address(s)].filter(Boolean).join(", ");
      const vars = {
        obor,
        objekt,
        datum: formatDate(v.date),
        cas: v.time,
        poznamka: v.note ? `\n${v.note}\n` : "",
        firma: org.name,
        telefon_text: org.phone ? ` nebo zavolejte na ${org.phone}` : "",
      };
      const body = fillTemplate(REMINDERS.jobBody, vars);
      try {
        await sendEmail({
          to: [to],
          subject: fillTemplate(REMINDERS.jobSubject, vars),
          text: body,
          html: textToHtml(body),
          replyTo: profile.email || org.email,
          fromName: org.name,
          attachments: [
            {
              filename: "termin.ics",
              contentType: "text/calendar",
              content: Buffer.from(buildIcs({ uid: `job-${jobId}@protokolar`, start: row.scheduled_at, minutes: v.duration, title: `${obor} – ${org.name}`, location: objekt })),
            },
          ],
        });
        await supabase.from("jobs").update({ client_notified_at: new Date().toISOString() }).eq("id", jobId);
        email = "ok";
      } catch (e) {
        email = e instanceof EmailError && e.message.includes("RESEND_API_KEY") ? "vypnuto" : "chyba";
      }
    }
  }
  revalidatePath("/app/zakazky");
  revalidatePath("/app");
  redirect(`/app/zakazky?ulozeno=1${email ? `&email=${email}` : ""}&den=${pragueParts(row.scheduled_at).date}`);
}

export async function cancelJobAction(fd: FormData) {
  const { supabase } = await getAppContext();
  const id = String(fd.get("id") ?? "");
  await supabase.from("jobs").update({ status: "canceled" }).eq("id", id);
  revalidatePath("/app/zakazky");
  redirect("/app/zakazky?zruseno=1");
}

export async function restoreJobAction(fd: FormData) {
  const { supabase } = await getAppContext();
  const id = String(fd.get("id") ?? "");
  await supabase.from("jobs").update({ status: "planned" }).eq("id", id);
  revalidatePath("/app/zakazky");
  redirect(`/app/zakazky/${id}`);
}
