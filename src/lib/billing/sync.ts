import "server-only";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/server";
import { PLANS } from "@/config/pricing";
import { stripe } from "./stripe";

type Admin = ReturnType<typeof createAdminClient>;

const STATUS: Record<string, "active" | "past_due" | "canceled"> = {
  active: "active",
  trialing: "active",
  past_due: "past_due",
  unpaid: "past_due",
  incomplete: "past_due",
  paused: "canceled",
  canceled: "canceled",
  incomplete_expired: "canceled",
};

async function orgIdFor(admin: Admin, sub: Stripe.Subscription) {
  if (sub.metadata?.org_id) return sub.metadata.org_id;
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const { data } = await admin.from("organizations").select("id").eq("stripe_customer_id", customer).maybeSingle();
  return data?.id as string | undefined;
}

/** Přepíše stav předplatného ze Stripe do organizace. */
export async function syncSubscription(admin: Admin, sub: Stripe.Subscription) {
  const orgId = await orgIdFor(admin, sub);
  if (!orgId) return;
  const status = STATUS[sub.status] ?? "canceled";
  const plan = (sub.metadata?.plan as keyof typeof PLANS) || undefined;
  const seatItem = sub.items.data.find((i) => i.price.metadata?.kind === "seat");
  const included = plan && PLANS[plan] ? PLANS[plan].includedUsers : 1;
  const periodEnd = Math.max(0, ...sub.items.data.map((i) => i.current_period_end ?? 0));
  const interval = sub.items.data[0]?.price.recurring?.interval === "year" ? "year" : "month";

  const { data: org } = await admin.from("organizations").select("past_due_since, stripe_subscription_id").eq("id", orgId).single();
  // Starší, už nahrazené předplatné nesmí přepsat aktuální
  if (org?.stripe_subscription_id && org.stripe_subscription_id !== sub.id && status === "canceled") return;

  const { error } = await admin
    .from("organizations")
    .update({
      ...(plan && PLANS[plan] ? { plan } : {}),
      subscription_status: status,
      billing_interval: interval,
      seats: included + (seatItem?.quantity ?? 0),
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      past_due_since: status === "past_due" ? (org?.past_due_since ?? new Date().toISOString()) : null,
      stripe_subscription_id: status === "canceled" ? null : sub.id,
      stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    })
    .eq("id", orgId);
  if (error) throw error;
}

/** Zaplacené jednorázové protokoly → kredity (jen jednou na platbu). */
export async function grantCredits(admin: Admin, session: Stripe.Checkout.Session) {
  const orgId = session.metadata?.org_id;
  const count = Number(session.metadata?.count);
  const months = Number(session.metadata?.months);
  if (!orgId || !count || !months || session.payment_status !== "paid") return;
  const expires = new Date();
  expires.setMonth(expires.getMonth() + months);
  const { error } = await admin.from("protocol_credits").insert({
    org_id: orgId,
    quantity: count,
    remaining: count,
    expires_at: expires.toISOString(),
    stripe_session_id: session.id,
    amount_czk: session.amount_total != null ? Math.round(session.amount_total / 100) : null,
  });
  if (error && error.code !== "23505") throw error; // 23505 = už připsáno
  // Po zkušební době bez předplatného → tarif „Jednorázově“
  const { data: org } = await admin.from("organizations").select("plan, subscription_status, trial_ends_at, stripe_subscription_id").eq("id", orgId).single();
  if (org && (org.plan === "trial" ? new Date(org.trial_ends_at) < new Date() : !org.stripe_subscription_id && org.subscription_status !== "active"))
{
    const { error: e } = await admin.from("organizations").update({ plan: "single", subscription_status: "active" }).eq("id", orgId);
    if (e) throw e;
  }
}

/** Po dokončení platby předplatného ve Stripe Checkout. */
export async function handleCheckoutCompleted(admin: Admin, session: Stripe.Checkout.Session) {
  if (session.mode === "payment") return grantCredits(admin, session);
  if (session.mode === "subscription" && session.subscription) {
    const id = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
    await syncSubscription(admin, await stripe().subscriptions.retrieve(id));
  }
}
