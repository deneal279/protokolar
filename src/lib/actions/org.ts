"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAppContext } from "@/lib/session";
import { PDF_COLORS } from "@/config/branding";
import { TEMPLATE_SLUGS } from "@/templates/registry";

const opt = z.string().trim().max(200).optional().transform((v) => v || null);
const companySchema = z.object({
  name: z.string().trim().min(2, "Vyplňte prosím název firmy.").max(200),
  ico: z.string().trim().regex(/^\d{0,8}$/, "IČO má nejvýše 8 číslic.").optional().transform((v) => v || null),
  dic: opt,
  street: opt,
  city: opt,
  zip: opt,
  phone: opt,
  email: z.string().trim().email("Zkontrolujte prosím e-mail.").optional().or(z.literal("")).transform((v) => v || null),
  web: opt,
});

async function owner() {
  const ctx = await getAppContext();
  return ctx.role === "owner" ? ctx : null;
}

export async function updateCompanyAction(_prev: unknown, fd: FormData) {
  const ctx = await owner();
  if (!ctx) return { error: "Údaje firmy může měnit jen majitel." };
  const parsed = companySchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await ctx.supabase.from("organizations").update(parsed.data).eq("id", ctx.org.id);
  if (error) return { error: "Uložení se nepovedlo. Zkuste to prosím znovu." };
  revalidatePath("/app", "layout");
  return { ok: true as const };
}

/** Logo nahrává prohlížeč do úložiště firmy; tady jen uložíme cestu (a ověříme, že je ve složce firmy). */
export async function setLogoPathAction(path: string | null) {
  const ctx = await owner();
  if (!ctx) return { ok: false };
  if (path && !path.startsWith(`${ctx.org.id}/logo/`)) return { ok: false };
  await ctx.supabase.from("organizations").update({ logo_path: path }).eq("id", ctx.org.id);
  revalidatePath("/app/nastaveni/firma");
  return { ok: true };
}

export async function savePdfSettingsAction(fd: FormData) {
  const ctx = await owner();
  if (!ctx) redirect("/app/nastaveni/vzhled-pdf?chyba=role");
  const color = String(fd.get("color") ?? "");
  const footer = String(fd.get("footer") ?? "").trim().slice(0, 160);
  const pdf_settings = {
    ...(ctx!.org.pdf_settings ?? {}),
    color: PDF_COLORS.some((c) => c.value === color) ? color : undefined,
    footer: footer || undefined,
  };
  await ctx!.supabase.from("organizations").update({ pdf_settings }).eq("id", ctx!.org.id);
  revalidatePath("/app/nastaveni/vzhled-pdf");
  redirect("/app/nastaveni/vzhled-pdf?ulozeno=1");
}

/** Vlastní texty e-mailu s protokolem podle oboru (prázdné = výchozí text šablony). */
export async function saveEmailTextsAction(fd: FormData) {
  const ctx = await owner();
  if (!ctx) redirect("/app/nastaveni/emaily?chyba=role");
  const next: Record<string, string> = { ...(ctx!.org.email_settings ?? {}) };
  for (const slug of TEMPLATE_SLUGS) {
    for (const k of ["subject", "body"] as const) {
      const key = `${slug}.${k}`;
      const v = String(fd.get(key) ?? "").trim().slice(0, k === "subject" ? 200 : 3000);
      if (v) next[key] = v;
      else delete next[key];
    }
  }
  await ctx!.supabase.from("organizations").update({ email_settings: next }).eq("id", ctx!.org.id);
  revalidatePath("/app/nastaveni/emaily");
  redirect("/app/nastaveni/emaily?ulozeno=1");
}
