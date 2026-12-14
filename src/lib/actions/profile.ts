"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAppContext } from "@/lib/session";
import { TEMPLATE_SLUGS } from "@/templates/registry";

/** Uloží podpis technika do profilu (pro další protokoly). */
export async function saveMySignatureAction(sourcePath: string) {
  const { supabase, org, user } = await getAppContext();
  if (!sourcePath.startsWith(`${org.id}/signatures/`)) return { ok: false };
  const target = `${org.id}/signatures/profil-${user.id}-${Date.now()}.png`;
  const { error } = await supabase.storage.from("files").copy(sourcePath, target);
  if (error) return { ok: false };
  await supabase.from("profiles").update({ signature_path: target }).eq("id", user.id);
  return { ok: true };
}

/** Podpis nakreslený přímo v nastavení (soubor už nahrál prohlížeč). */
export async function setMySignaturePathAction(path: string | null) {
  const { supabase, org, user } = await getAppContext();
  if (path && !path.startsWith(`${org.id}/signatures/`)) return { ok: false };
  await supabase.from("profiles").update({ signature_path: path }).eq("id", user.id);
  revalidatePath("/app/nastaveni/profil");
  return { ok: true };
}

const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Vyplňte jméno a příjmení.").max(120),
  phone: z.string().trim().max(40).optional(),
  certificate_number: z.string().trim().max(120).optional(),
});

export async function updateProfileAction(_prev: unknown, fd: FormData) {
  const parsed = profileSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { supabase, user, profile } = await getAppContext();
  // Osvědčení podle oboru: pole cert:<šablona>
  const certificates = { ...(profile?.certificates ?? {}) } as Record<string, string>;
  for (const slug of TEMPLATE_SLUGS) {
    const v = String(fd.get(`cert:${slug}`) ?? "").trim().slice(0, 120);
    if (v) certificates[slug] = v;
    else delete certificates[slug];
  }
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
      certificate_number: parsed.data.certificate_number || null,
      certificates,
    })
    .eq("id", user.id);
  if (error) return { error: "Uložení se nepovedlo. Zkuste to prosím znovu." };
  revalidatePath("/app", "layout");
  return { ok: true as const };
}
