import "server-only";
import Stripe from "stripe";
import { PLANS, SINGLE, yearlyPrice, type PlanId } from "@/config/pricing";
import { APP } from "@/config/app";

export class BillingError extends Error {}

export const isStripeConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY);

let client: Stripe | null = null;
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new BillingError("Platby zatím nejsou zapnuté (chybí klíč Stripe). Ozvěte se prosím provozovateli.");
  client ??= new Stripe(key);
  return client;
}

export type PaidPlan = Exclude<PlanId, "trial" | "single">;
export type Interval = "month" | "year";

/**
 * Cena ve Stripe se vytvoří automaticky podle src/config/pricing.ts (nic se nezadává ručně v Stripe).
 * Klíč obsahuje i částku – po změně ceníku vznikne nová cena, stávající předplatná zůstávají na původní.
 */
async function ensurePrice(opts: { key: string; name: string; amountCzk: number; interval?: Interval; kind: string; plan?: string }) {
  const s = stripe();
  const found = await s.prices.list({ lookup_keys: [opts.key], active: true, limit: 1 });
  if (found.data[0]) return found.data[0].id;
  const price = await s.prices.create({
    currency: "czk",
    unit_amount: opts.amountCzk * 100,
    lookup_key: opts.key,
    recurring: opts.interval ? { interval: opts.interval } : undefined,
    product_data: { name: opts.name },
    metadata: { app: "protokolar", kind: opts.kind, plan: opts.plan ?? "" },
  });
  return price.id;
}

/** Ceny pro tarif: základ + (u Týmu) další uživatel. */
export async function planPrices(plan: PaidPlan, interval: Interval) {
  const p = PLANS[plan];
  const amount = (monthly: number) => (interval === "year" ? yearlyPrice(monthly) : monthly);
  const label = interval === "year" ? "ročně" : "měsíčně";
  const base = await ensurePrice({
    key: `protokolar_${plan}_${interval}_${amount(p.monthly!)}`,
    name: `${APP.name} – tarif ${p.name} (${label})`,
    amountCzk: amount(p.monthly!),
    interval,
    kind: "base",
    plan,
  });
  const seat = p.extraUserMonthly
    ? await ensurePrice({
        key: `protokolar_${plan}_seat_${interval}_${amount(p.extraUserMonthly)}`,
        name: `${APP.name} – další uživatel (${label})`,
        amountCzk: amount(p.extraUserMonthly),
        interval,
        kind: "seat",
        plan,
      })
    : null;
  return { base, seat };
}

/** Jednorázové protokoly: 1 ks nebo balíček. */
export async function creditPrice(kind: "single" | "pack") {
  if (kind === "single")
    return {
      price: await ensurePrice({ key: `protokolar_single_${SINGLE.perProtocol}`, name: `${APP.name} – 1 protokol`, amountCzk: SINGLE.perProtocol, kind: "credit" }),
      count: 1,
      months: SINGLE.perProtocolValidityMonths,
      amount: SINGLE.perProtocol,
    };
  return {
    price: await ensurePrice({
      key: `protokolar_pack${SINGLE.pack.count}_${SINGLE.pack.price}`,
      name: `${APP.name} – balíček ${SINGLE.pack.count} protokolů`,
      amountCzk: SINGLE.pack.price,
      kind: "credit",
    }),
    count: SINGLE.pack.count,
    months: SINGLE.pack.validityMonths,
    amount: SINGLE.pack.price,
  };
}
