"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAppContext } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/server";
import { DEMO_CLIENT, DEMO_SITE, demoItems } from "@/lib/demo/data";
import { addMonths, pragueDate } from "@/lib/datetime";
import { getTemplate } from "@/templates";

/**
 * Ukázkový protokol na smyšlených datech: klient, objekt a 6 hasicích přístrojů.
 * Ukázka se nepočítá do limitu ani do zkušební doby a neposílají se k ní připomínky.
 */
export async function createDemoAction() {
  const { org, user, access } = await getAppContext();
  if (!access.canCreate) redirect("/app/nastaveni/predplatne");
  const admin = createAdminClient();

  // Už existuje rozpracovaná ukázka? Otevřít ji.
  const { data: existing } = await admin.from("protocols").select("id").eq("org_id", org.id).eq("is_demo", true).eq("status", "draft").limit(1).maybeSingle();
  if (existing) redirect(`/app/protokoly/${existing.id}`);

  const { data: client } = await admin.from("clients").insert({ ...DEMO_CLIENT, org_id: org.id, is_demo: true }).select("id").single();
  if (!client) redirect("/app?chyba=ukazka");
  const { data: site } = await admin.from("sites").insert({ ...DEMO_SITE, org_id: org.id, client_id: client!.id }).select("id").single();
  if (!site) redirect("/app?chyba=ukazka");

  const tpl = getTemplate("hasicske-pristroje")!;
  const { data: protocol } = await admin
    .from("protocols")
    .insert({
      org_id: org.id,
      template: tpl.meta.slug,
      client_id: client!.id,
      site_id: site!.id,
      technician_id: user.id,
      created_by: user.id,
      is_demo: true,
      inspection_date: pragueDate(),
      next_due_date: addMonths(pragueDate(), tpl.nextDue.months ?? 12),
    })
    .select("id")
    .single();
  if (!protocol) redirect("/app?chyba=ukazka");

  // Přístroje bez výsledku – kontrolu si uživatel proklikne sám
  await admin.from("protocol_items").insert(
    demoItems().map((it) => ({ org_id: org.id, protocol_id: protocol!.id, position: it.position, data: it.data })),
  );
  revalidatePath("/app");
  redirect(`/app/protokoly/${protocol!.id}`);
}

/** Smaže všechna ukázková data firmy (klienty, objekty, protokoly a jejich soubory). */
export async function deleteDemoAction() {
  const { org, role } = await getAppContext();
  if (role !== "owner") redirect("/app");
  const admin = createAdminClient();
  const { data: protocols } = await admin.from("protocols").select("id, pdf_path").eq("org_id", org.id).eq("is_demo", true);
  const ids = (protocols ?? []).map((p) => p.id);
  if (ids.length) {
    const [{ data: photos }, { data: sigs }] = await Promise.all([
      admin.from("photos").select("path").in("protocol_id", ids),
      admin.from("signatures").select("path").in("protocol_id", ids),
    ]);
    const files = [...(protocols ?? []).map((p) => p.pdf_path), ...(photos ?? []).map((p) => p.path), ...(sigs ?? []).map((s) => s.path)].filter(
      (p): p is string => !!p && p.startsWith(`${org.id}/`),
    );
    if (files.length) await admin.storage.from("files").remove(files);
    await admin.from("reminders").delete().in("protocol_id", ids);
    await admin.from("protocols").delete().in("id", ids);
  }
  await admin.from("clients").delete().eq("org_id", org.id).eq("is_demo", true);
  revalidatePath("/app", "layout");
  redirect("/app?ukazka=smazana");
}

/** Skrýt úvodního průvodce. */
export async function finishOnboardingAction() {
  const { supabase, org, role } = await getAppContext();
  if (role === "owner") await supabase.from("organizations").update({ onboarding_completed_at: new Date().toISOString() }).eq("id", org.id);
  revalidatePath("/app");
  redirect("/app");
}
