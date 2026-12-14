import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PAST_DUE_GRACE_DAYS, type PlanId } from "@/config/pricing";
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
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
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
    access: accessState(org, await loadCredits(supabase, org.id)),
  };
});

export type AccessState = {
  /** Smí vytvářet nové protokoly. */
  canCreate: boolean;
  reason: "ok" | "trial" | "credits" | "trial_expired" | "past_due" | "read_only";
  /** Čím se platí: předplatné, zkušební doba, nebo zakoupené jednorázové protokoly. */
  mode: "subscription" | "trial" | "credits" | "none";
  trialDaysLeft: number | null;
  /** Zbývající zakoupené protokoly (platné). */
  credits: number;
};

const PAID_PLANS = ["start", "profi", "team"];

/** Stav přístupu podle tarifu, stavu platby a zakoupených protokolů. Vynucuje se na serveru. */
export function accessState(org: Organization, credits = 0): AccessState {
  const base = { credits, trialDaysLeft: null };
  const paid = PAID_PLANS.includes(org.plan);
  if (paid && org.subscription_status === "active") return { ...base, canCreate: true, reason: "ok", mode: "subscription" };
  if (paid && org.subscription_status === "past_due") {
    const since = org.past_due_since ? new Date(org.past_due_since).getTime() : Date.now();
    if (Date.now() - since < PAST_DUE_GRACE_DAYS * 864e5)
      return { ...base, canCreate: true, reason: "past_due", mode: "subscription" };
  }
  if (org.plan === "trial") {
    const left = daysUntil(org.trial_ends_at);
    if (left > 0) return { ...base, canCreate: true, reason: "trial", mode: "trial", trialDaysLeft: left };
  }
  if (credits > 0) return { ...base, canCreate: true, reason: "credits", mode: "credits" };
  return {
    ...base,
    canCreate: false,
    reason: org.plan === "trial" ? "trial_expired" : org.subscription_status === "past_due" ? "past_due" : "read_only",
    mode: "none",
    trialDaysLeft: org.plan === "trial" ? 0 : null,
  };
}

/** Zbývající platné jednorázové protokoly. */
export async function loadCredits(supabase: { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown }> }, orgId: string) {
  const { data } = await supabase.rpc("credits_available", { p_org: orgId });
  return typeof data === "number" ? data : 0;
}
