"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAppContext } from "@/lib/session";

export type ActionState = { error?: string; ok?: string } | undefined;

const opt = z.string().trim().max(300).optional().transform((v) => (v ? v : null));

const clientSchema = z.object({
  kind: z.enum(["company", "person"]).default("company"),
  name: z.string().trim().min(2, "Vyplňte prosím jméno nebo název."),
  ico: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v.replace(/\s/g, "") : null))
    .refine((v) => !v || /^\d{8}$/.test(v), "IČO má 8 číslic."),
  dic: opt,
  contact_person: opt,
  email: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => !v || z.string().email().safeParse(v).success, "Zkontrolujte prosím e-mail."),
  phone: opt,
  street: opt,
  city: opt,
  zip: opt,
  note: opt,
});

const siteSchema = z.object({
  site_name: z.string().trim().max(200).optional(),
  site_street: opt,
  site_city: opt,
  site_zip: opt,
});

function form(fd: FormData) {
  return Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string"));
}

/** Nový klient (+ volitelně první objekt). Po uložení přesměruje. */
export async function createClientAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, org } = await getAppContext();
  const parsed = clientSchema.safeParse(form(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const site = siteSchema.parse(form(fd));

  const { data: client, error } = await supabase
    .from("clients")
    .insert({ ...parsed.data, org_id: org.id })
    .select("id")
    .single();
  if (error || !client) return { error: "Klienta se nepodařilo uložit. Zkuste to prosím znovu." };

  // Objekt: pokud není zadán, vytvoříme ho z adresy klienta.
  const sameAsClient = fd.get("site_same") === "on";
  const siteRow = {
    org_id: org.id,
    client_id: client.id,
    name: site.site_name || (sameAsClient || !site.site_street ? "Sídlo / hlavní adresa" : site.site_street),
    street: sameAsClient ? parsed.data.street : site.site_street,
    city: sameAsClient ? parsed.data.city : site.site_city,
    zip: sameAsClient ? parsed.data.zip : site.site_zip,
  };
  const { data: newSite } = await supabase.from("sites").insert(siteRow).select("id").single();

  revalidatePath("/app/klienti");
  const next = String(fd.get("next") ?? "");
  if (next === "protocol" && newSite) {
    redirect(`/app/novy/${encodeURIComponent(String(fd.get("template")))}?objekt=${newSite.id}`);
  }
  redirect(`/app/klienti/${client.id}`);
}

export async function updateClientAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await getAppContext();
  const id = String(fd.get("id"));
  const parsed = clientSchema.safeParse(form(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await supabase
    .from("clients")
    .update({ ...parsed.data, reminders_opt_out: fd.get("reminders_opt_out") === "on" })
    .eq("id", id);
  if (error) return { error: "Změny se nepodařilo uložit." };
  revalidatePath(`/app/klienti/${id}`);
  redirect(`/app/klienti/${id}`);
}

const siteFormSchema = z.object({
  client_id: z.string().uuid(),
  name: z.string().trim().min(2, "Vyplňte prosím název objektu (např. Provozovna Brno)."),
  street: opt,
  city: opt,
  zip: opt,
  note: opt,
});

export async function createSiteAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase, org } = await getAppContext();
  const parsed = siteFormSchema.safeParse(form(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { data, error } = await supabase
    .from("sites")
    .insert({ ...parsed.data, org_id: org.id })
    .select("id")
    .single();
  if (error || !data) return { error: "Objekt se nepodařilo uložit." };
  revalidatePath(`/app/klienti/${parsed.data.client_id}`);
  redirect(`/app/objekty/${data.id}`);
}

export async function updateSiteAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await getAppContext();
  const id = String(fd.get("id"));
  const parsed = siteFormSchema.safeParse(form(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await supabase.from("sites").update(parsed.data).eq("id", id);
  if (error) return { error: "Změny se nepodařilo uložit." };
  revalidatePath(`/app/objekty/${id}`);
  redirect(`/app/objekty/${id}`);
}
