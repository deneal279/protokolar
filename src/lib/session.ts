import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { PlanId } from "@/config/pricing";
import { daysUntil } from "@/lib/utils";

export interface Organization {
  id: string;
  name: string;
  ico: string | null;
  dic: string | null;
  street: string | null;
  city: string | null;
  zip: string | null;
  phone: string | null;
  email: string | null;
  web: string | null;
  logo_path: string | null;
  templates: string[];
  plan: PlanId;
  billing_interval: "month" | "year" | null;
  subscription_status: "trialing" | "active" | "past_due" | "canceled" | "read_only";
  trial_ends_at: string;
  current_period_end: string | null;
  past_due_since: string | null;
  seats: number;
  onboarding_completed_at: string | null;
}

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
    access: accessState(org),
  };
});

export type AccessState = {
  /** Smí vytvářet nové protokoly. */
  canCreate: boolean;
  reason: "ok" | "trial" | "trial_expired" | "past_due" | "read_only";
  trialDaysLeft: number | null;
};

/** Zjednodušený stav přístupu (limity podle počtu protokolů doplní fáze 4). */
export function accessState(org: Organization): AccessState {
  if (org.plan === "trial") {
    const left = daysUntil(org.trial_ends_at);
    return left > 0
      ? { canCreate: true, reason: "trial", trialDaysLeft: left }
      : { canCreate: false, reason: "trial_expired", trialDaysLeft: 0 };
  }
  if (org.subscription_status === "read_only" || org.subscription_status === "canceled")
    return { canCreate: false, reason: "read_only", trialDaysLeft: null };
  if (org.subscription_status === "past_due") return { canCreate: true, reason: "past_due", trialDaysLeft: null };
  return { canCreate: true, reason: "ok", trialDaysLeft: null };
}
