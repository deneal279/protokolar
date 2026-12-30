import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/billing/stripe";
import { grantCredits, handleCheckoutCompleted, syncSubscription } from "@/lib/billing/sync";
import { reportError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/server";

/** Stripe sem posílá výsledky plateb. Bez platného podpisu (STRIPE_WEBHOOK_SECRET) nic nezpracujeme. */
export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return NextResponse.json({ error: "Webhook není nastaven." }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await req.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Neplatný podpis." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: seen } = await admin.from("stripe_events").select("id").eq("id", event.id).maybeSingle();
  if (seen) return NextResponse.json({ received: true, duplicate: true });

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutCompleted(admin, event.data.object);
        break;
      case "checkout.session.async_payment_succeeded":
        await grantCredits(admin, event.data.object);
        break;
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        // Zprávy nemusí přijít ve správném pořadí → vzít vždy aktuální stav
        await syncSubscription(admin, await stripe().subscriptions.retrieve(event.data.object.id));
        break;
      default:
        break;
    }
  } catch (err) {
    await reportError(`Platby – zpráva ze Stripe (${event.type})`, err);
    // 500 → Stripe zkusí doručit znovu
    return NextResponse.json({ error: "Zpracování selhalo." }, { status: 500 });
  }

  await admin.from("stripe_events").insert({ id: event.id, type: event.type });
  return NextResponse.json({ received: true });
}
