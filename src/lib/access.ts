/** Tarif a přístup organizace – čisté funkce bez závislosti na Next.js (použitelné i v cronu a testech). */
import { PAST_DUE_GRACE_DAYS, type PlanId } from "@/config/pricing";
import { daysUntil } from "@/lib/utils";

export interface Organization {
  id: string;
  name: string;
  ico: string | null;
  dic: string | null;
  email_settings?: Record<string, string> | null;
  pdf_settings?: { color?: string; footer?: string } | null;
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
