import "server-only";
export { accessState, loadCredits, type AccessState, type Organization } from "@/lib/access";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadCredits, accessState, type Organization } from "@/lib/access";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  certificate_number: string | null;
  certificates: Record<string, string> | null;
  signature_path: string | null;
  current_org_id: string | null;
}

/** Načte přihlášeného uživatele, jeho profil a aktuální organizaci. Bez přihlášení přesměruje. */
export const getAppContext = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/prihlaseni");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  const { data: memberships } = await supabase
    .from("memberships")
    .select("org_id, role")
    .eq("user_id", user.id);

  const membership =
    memberships?.find((m) => m.org_id === profile?.current_org_id) ?? memberships?.[0] ?? null;
  if (!membership) redirect("/prihlaseni?chyba=odkaz");

  const { data: org } = await supabase
    .from("organizations")
    .select("*")
    .eq("id", membership.org_id)
    .single<Organization>();
  if (!org) redirect("/prihlaseni?chyba=odkaz");

  return {
    supabase,
    user,
    profile: profile!,
    org,
    role: membership.role as "owner" | "technician",
    access: accessState(org, await loadCredits(supabase, org.id)),
  };
});

