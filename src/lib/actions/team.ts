"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAppContext } from "@/lib/session";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { seatLimit } from "@/lib/team";
import { loadInvitation } from "@/lib/invitations";
import { EmailError, sendEmail, textToHtml } from "@/lib/email/send";
import { APP, siteUrl } from "@/config/app";

const PAGE = "/app/nastaveni/uzivatele";
const back = (q: string) => redirect(`${PAGE}?${q}`);

async function ownerContext() {
  const ctx = await getAppContext();
  if (ctx.role !== "owner") back("chyba=role");
  return ctx;
}

/** Pozvat kolegu e-mailem. Kontroluje počet míst v tarifu. */
export async function inviteAction(fd: FormData) {
  const { supabase, org, user, profile } = await ownerContext();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const role = fd.get("role") === "owner" ? "owner" : "technician";
  if (!z.string().email().safeParse(email).success) back("chyba=email");

  const [{ count: members }, { count: pending }, { data: memberProfiles }] = await Promise.all([
    supabase.from("memberships").select("user_id", { count: "exact", head: true }).eq("org_id", org.id),
    supabase.from("invitations").select("id", { count: "exact", head: true }).eq("org_id", org.id).is("accepted_at", null).gt("expires_at", new Date().toISOString()),
    supabase.from("memberships").select("user_id, profiles(email)").eq("org_id", org.id),
  ]);
  const already = ((memberProfiles ?? []) as unknown as { profiles: { email: string | null } | null }[]).some((m) => m.profiles?.email?.toLowerCase() === email);
  if (already) back("chyba=clen");
  if ((members ?? 0) + (pending ?? 0) >= seatLimit(org)) back("chyba=mista");

  const admin = createAdminClient();
  // Případnou starou nepřijatou pozvánku na stejný e-mail nahradit
  await admin.from("invitations").delete().eq("org_id", org.id).ilike("email", email).is("accepted_at", null);
  const { data: inv, error } = await admin.from("invitations").insert({ org_id: org.id, email, role, invited_by: user.id }).select("id").single();
  if (error || !inv) back("chyba=ulozeni");

  const link = `${siteUrl()}/pozvanka/${inv!.id}`;
  const who = profile.full_name || profile.email || "Kolega";
  const body = `Dobrý den,\n\n${who} vás zve do týmu firmy ${org.name} v aplikaci ${APP.name} – protokoly z kontrol přímo v mobilu.\n\nPozvánku přijmete tady (platí 14 dní):\n${link}\n\nS pozdravem\n${org.name}`;
  try {
    await sendEmail({ to: [email], subject: `Pozvánka do týmu ${org.name}`, text: body, html: textToHtml(body), replyTo: profile.email, fromName: org.name });
  } catch (e) {
    revalidatePath(PAGE);
    back(`pozvano=${encodeURIComponent(email)}&email=${e instanceof EmailError && e.message.includes("RESEND_API_KEY") ? "vypnuto" : "chyba"}`);
  }
  revalidatePath(PAGE);
  back(`pozvano=${encodeURIComponent(email)}`);
}

export async function cancelInviteAction(fd: FormData) {
  const { org } = await ownerContext();
  await createAdminClient().from("invitations").delete().eq("id", String(fd.get("id"))).eq("org_id", org.id).is("accepted_at", null);
  revalidatePath(PAGE);
  back("zruseno=1");
}

export async function changeRoleAction(fd: FormData) {
  const { supabase, org } = await ownerContext();
  const role = fd.get("role") === "owner" ? "owner" : "technician";
  const { error } = await supabase.from("memberships").update({ role }).eq("org_id", org.id).eq("user_id", String(fd.get("user_id")));
  if (error) back("chyba=majitel");
  revalidatePath(PAGE);
  back("ulozeno=1");
}

export async function removeMemberAction(fd: FormData) {
  const { supabase, org, user } = await ownerContext();
  const uid = String(fd.get("user_id"));
  if (uid === user.id) back("chyba=sebe");
  const { error } = await supabase.from("memberships").delete().eq("org_id", org.id).eq("user_id", uid);
  if (error) back("chyba=majitel");
  revalidatePath(PAGE);
  back("odebrano=1");
}

/** Přijetí pozvánky přihlášeným uživatelem (už má účet). E-mail musí odpovídat pozvánce. */
export async function acceptInviteAction(fd: FormData) {
  const id = String(fd.get("id") ?? "");
  const inv = await loadInvitation(id);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/prihlaseni?next=/pozvanka/${id}`);
  if (!inv || inv.accepted || inv.expired) redirect(`/pozvanka/${id}`);
  if (user.email?.toLowerCase() !== inv.email.toLowerCase()) redirect(`/pozvanka/${id}?chyba=email`);

  const admin = createAdminClient();
  const { data: claimed } = await admin.from("invitations").update({ accepted_at: new Date().toISOString() }).eq("id", inv.id).is("accepted_at", null).select("id");
  if (claimed?.length) {
    await admin.from("memberships").upsert({ org_id: inv.orgId, user_id: user.id, role: inv.role }, { onConflict: "org_id,user_id", ignoreDuplicates: true });
  }
  await supabase.from("profiles").update({ current_org_id: inv.orgId }).eq("id", user.id);
  redirect("/app?vitejte=tym");
}

/** Přepnutí mezi firmami (uživatel je členem více firem). */
export async function switchOrgAction(fd: FormData) {
  const { supabase, user } = await getAppContext();
  await supabase.from("profiles").update({ current_org_id: String(fd.get("org_id")) }).eq("id", user.id);
  revalidatePath("/app", "layout");
  redirect("/app");
}
