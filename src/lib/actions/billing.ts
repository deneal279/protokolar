"use server";

import { redirect } from "next/navigation";
import { getAppContext } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/server";
import { reportError } from "@/lib/errors";
import { siteUrl } from "@/config/app";
import { PLANS } from "@/config/pricing";
import { BillingError, creditPrice, planPrices, stripe, type Interval, type PaidPlan } from "@/lib/billing/stripe";
import { syncSubscription } from "@/lib/billing/sync";

const BACK = "/app/nastaveni/predplatne";

async function ownerContext() {
  const ctx = await getAppContext();
  if (ctx.role !== "owner") redirect(`${BACK}?chyba=role`);
  return ctx;
}

async function fail(e: unknown): Promise<never> {
  if (e instanceof BillingError) redirect(`${BACK}?chyba=nastaveni`);
  // redirect() vyhazuje vlastní chybu – tu propustit
  if (e && typeof e === "object" && "digest" in e) throw e;
  await reportError("Platby (Stripe)", e);
  redirect(`${BACK}?chyba=stripe`);
}

/** Zákazník ve Stripe pro organizaci (vytvoří se při první platbě). */
async function ensureCustomer(ctx: Awaited<ReturnType<typeof getAppContext>>) {
  if (ctx.org.stripe_customer_id) return ctx.org.stripe_customer_id;
  const customer = await stripe().customers.create({
    name: ctx.org.name,
    email: ctx.org.email || ctx.user.email || undefined,
    preferred_locales: ["cs"],
    metadata: { org_id: ctx.org.id, ico: ctx.org.ico ?? "" },
  });
  await createAdminClient().from("organizations").update({ stripe_customer_id: customer.id }).eq("id", ctx.org.id);
  return customer.id;
}

/** Výběr nebo změna tarifu. */
export async function choosePlanAction(fd: FormData) {
  const ctx = await ownerContext();
  const plan = String(fd.get("plan")) as PaidPlan;
  const interval: Interval = fd.get("interval") === "year" ? "year" : "month";
  if (!PLANS[plan]) redirect(`${BACK}?chyba=tarif`);
  const included = PLANS[plan].includedUsers;
  const seats = plan === "team" ? Math.min(50, Math.max(included, Number(fd.get("seats")) || included)) : included;
  const extra = seats - included;

  let url: string | null = null;
  try {
    const prices = await planPrices(plan, interval);
    const meta = { org_id: ctx.org.id, plan, interval };

    // Už má předplatné → změna tarifu (doplatek/přeplatek se dorovná v další faktuře)
    if (ctx.org.stripe_subscription_id && ctx.org.subscription_status !== "canceled") {
      const s = stripe();
      const sub = await s.subscriptions.retrieve(ctx.org.stripe_subscription_id);
      const baseItem = sub.items.data.find((i) => i.price.metadata?.kind !== "seat") ?? sub.items.data[0];
      const seatItem = sub.items.data.find((i) => i.price.metadata?.kind === "seat");
      const items: { id?: string; price?: string; quantity?: number; deleted?: boolean }[] = [{ id: baseItem.id, price: prices.base, quantity: 1 }];
      if (extra > 0 && prices.seat) items.push(seatItem ? { id: seatItem.id, price: prices.seat, quantity: extra } : { price: prices.seat, quantity: extra });
      else if (seatItem) items.push({ id: seatItem.id, deleted: true });
      const updated = await s.subscriptions.update(sub.id, { items, metadata: meta, cancel_at_period_end: false, proration_behavior: "create_prorations" });
      await syncSubscription(createAdminClient(), updated);
      url = `${BACK}?zmena=ok`;
    } else {
      const customer = await ensureCustomer(ctx);
      const session = await stripe().checkout.sessions.create({
        mode: "subscription",
        customer,
        client_reference_id: ctx.org.id,
        line_items: [{ price: prices.base, quantity: 1 }, ...(extra > 0 && prices.seat ? [{ price: prices.seat, quantity: extra }] : [])],
        subscription_data: { metadata: meta },
        metadata: meta,
        locale: "cs",
        billing_address_collection: "required",
        tax_id_collection: { enabled: true },
        customer_update: { name: "auto", address: "auto" },
        allow_promotion_codes: true,
        success_url: `${siteUrl()}${BACK}?platba=ok`,
        cancel_url: `${siteUrl()}${BACK}?platba=zruseno`,
      });
      url = session.url;
    }
  } catch (e) {
    await fail(e);
  }
  redirect(url ?? BACK);
}

/** Nákup jednorázových protokolů (1 ks / balíček). */
export async function buyCreditsAction(fd: FormData) {
  const ctx = await ownerContext();
  const kind = fd.get("kind") === "pack" ? "pack" : "single";
  let url: string | null = null;
  try {
    const offer = await creditPrice(kind);
    const customer = await ensureCustomer(ctx);
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      customer,
      client_reference_id: ctx.org.id,
      line_items: [{ price: offer.price, quantity: 1 }],
      metadata: { org_id: ctx.org.id, kind, count: String(offer.count), months: String(offer.months) },
      invoice_creation: { enabled: true },
      locale: "cs",
      billing_address_collection: "required",
      tax_id_collection: { enabled: true },
      customer_update: { name: "auto", address: "auto" },
      success_url: `${siteUrl()}${BACK}?platba=ok`,
      cancel_url: `${siteUrl()}${BACK}?platba=zruseno`,
    });
    url = session.url;
  } catch (e) {
    await fail(e);
  }
  redirect(url ?? BACK);
}

/** Správa karty, faktur a zrušení předplatného (zákaznický portál Stripe). */
export async function openPortalAction() {
  const ctx = await ownerContext();
  let url: string | null = null;
  try {
    const customer = await ensureCustomer(ctx);
    const session = await stripe().billingPortal.sessions.create({ customer, return_url: `${siteUrl()}${BACK}`, locale: "cs" });
    url = session.url;
  } catch (e) {
    await fail(e);
  }
  redirect(url ?? BACK);
}
