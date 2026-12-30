import Link from "next/link";
import type { Metadata } from "next";
import { Check, CreditCard, Receipt } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PLAN_LABEL, PLANS, SINGLE, TRIAL, YEARLY_MONTHS_PAID, formatCzk, yearlyPrice } from "@/config/pricing";
import { buyCreditsAction, choosePlanAction, openPortalAction } from "@/lib/actions/billing";
import { isStripeConfigured } from "@/lib/billing/stripe";
import { monthlyProtocolCount } from "@/lib/limits";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Předplatné" };

const ERRORS: Record<string, string> = {
  role: "Tarif a platby může měnit jen majitel účtu.",
  nastaveni: "Platby zatím nejsou zapnuté. Provozovatel musí doplnit klíče Stripe.",
  stripe: "Platební bránu se nepodařilo otevřít. Zkuste to prosím za chvíli znovu.",
  tarif: "Neznámý tarif.",
};

const STATUS_LABEL: Record<string, string> = {
  trialing: "zkušební doba",
  active: "aktivní",
  past_due: "neuhrazená platba",
  canceled: "zrušeno",
  read_only: "jen pro čtení",
};

export default async function PredplatnePage({ searchParams }: PageProps<"/app/nastaveni/predplatne">) {
  const { supabase, org, access, role } = await getAppContext();
  const sp = await searchParams;
  const yearly = sp.obdobi === "rok";
  const interval = yearly ? "year" : "month";
  const isOwner = role === "owner";
  const stripeOn = isStripeConfigured();
  const subscribed = access.mode === "subscription" && ["start", "profi", "team"].includes(org.plan);

  const [{ data: credits }, used] = await Promise.all([
    supabase.from("protocol_credits").select("remaining, expires_at").gt("remaining", 0).gt("expires_at", new Date().toISOString()).order("expires_at"),
    monthlyProtocolCount(supabase, org.id),
  ]);
  const plan = subscribed ? PLANS[org.plan as keyof typeof PLANS] : null;

  return (
    <>
      <PageHeader title="Předplatné" subtitle="Ceny jsou konečné – provozovatel není plátce DPH." />

      {sp.platba === "ok" && (
        <Alert tone="ok" className="mb-4">Děkujeme, platba proběhla. Tarif nebo protokoly se aktivují během několika sekund – případně obnovte stránku.</Alert>
      )}
      {sp.platba === "zruseno" && <Alert className="mb-4">Platba byla zrušena, nic se neúčtovalo.</Alert>}
      {sp.zmena === "ok" && <Alert tone="ok" className="mb-4">Tarif byl změněn. Rozdíl v ceně se dorovná v příští faktuře.</Alert>}
      {sp.limit && <Alert tone="warn" className="mb-4">Pro další protokol vyberte prosím tarif nebo dokupte protokol.</Alert>}
      {typeof sp.chyba === "string" && ERRORS[sp.chyba] && <Alert tone="danger" className="mb-4">{ERRORS[sp.chyba]}</Alert>}
      {!stripeOn && <Alert tone="warn" className="mb-4">Platby zatím nejsou zapnuté (chybí klíč Stripe – návod v README). Ceník níže je jen pro informaci.</Alert>}
      {!isOwner && <Alert className="mb-4">Tarif a platby spravuje majitel účtu.</Alert>}

      {/* Aktuální stav */}
      <Card className="mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Aktuální tarif</p>
            <p className="text-2xl font-extrabold text-primary-900">
              {PLAN_LABEL[org.plan]}
              {plan && org.billing_interval && <span className="ml-2 text-base font-semibold text-muted-foreground">({org.billing_interval === "year" ? "ročně" : "měsíčně"})</span>}
            </p>
            <p className="text-sm">
              Stav: <b>{access.canCreate ? STATUS_LABEL[org.subscription_status] ?? org.subscription_status : "jen pro čtení"}</b>
              {org.current_period_end && subscribed && <> · další platba {formatDate(org.current_period_end)}</>}
            </p>
            {org.plan === "trial" && (
              <p className="text-sm">
                Zkušební doba do <b>{formatDate(org.trial_ends_at)}</b>
                {access.trialDaysLeft ? ` (zbývá ${access.trialDaysLeft} dní)` : ""} nebo do {TRIAL.protocolLimit} protokolů – co nastane dřív.
              </p>
            )}
            {org.plan === "start" && subscribed && (
              <p className="text-sm">Tento měsíc: {used} z {PLANS.start.monthlyLimit} protokolů.</p>
            )}
            {plan?.fairUse && used > plan.fairUse && (
              <p className="text-sm text-warn-700">Tento měsíc máte {used} protokolů – nad rámec férového využití ({plan.fairUse}). Zatím jen upozorňujeme.</p>
            )}
            {org.plan === "team" && <p className="text-sm">Uživatelů v tarifu: {org.seats}</p>}
            {access.credits > 0 && (
              <p className="text-sm">
                Zakoupené protokoly: <b>{access.credits}</b>
                {credits?.[0] && <> (nejbližší vyprší {formatDate(credits[0].expires_at)})</>}
              </p>
            )}
          </div>
          {isOwner && stripeOn && org.stripe_customer_id && (
            <form action={openPortalAction}>
              <Button variant="outline">
                <Receipt /> Karta, faktury, zrušení
              </Button>
            </form>
          )}
        </div>
      </Card>

      {/* Přepínač období */}
      <div className="mb-4 inline-flex rounded-xl bg-muted p-1" role="tablist" aria-label="Období platby">
        {[
          { href: "?obdobi=mesic", on: !yearly, label: "Měsíčně" },
          { href: "?obdobi=rok", on: yearly, label: `Ročně – ${12 - YEARLY_MONTHS_PAID} měsíce zdarma` },
        ].map((t) => (
          <Link key={t.href} href={t.href} role="tab" aria-selected={t.on} className={cn("rounded-lg px-4 py-2 text-sm font-semibold", t.on ? "bg-white text-primary-900 shadow-sm" : "text-muted-foreground")}>
            {t.label}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {Object.values(PLANS).map((p) => {
          const price = yearly ? yearlyPrice(p.monthly!) : p.monthly!;
          const current = subscribed && org.plan === p.id && org.billing_interval === interval;
          return (
            <Card key={p.id} className={cn("flex flex-col", p.recommended && "border-2 border-accent-600")}>
              {p.recommended && <p className="mb-1 text-xs font-bold text-accent-700 uppercase">Doporučujeme</p>}
              <CardTitle>{p.name}</CardTitle>
              <p className="text-sm text-muted-foreground">{p.audience}</p>
              <p className="mt-3 text-3xl font-extrabold text-primary-900">
                {formatCzk(price)}
                <span className="text-base font-semibold text-muted-foreground"> / {yearly ? "rok" : "měsíc"}</span>
              </p>
              {yearly && <p className="text-sm text-muted-foreground">= {formatCzk(Math.round(price / 12))} měsíčně</p>}
              <ul className="my-4 flex-1 space-y-1.5 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-ok-600" />{f}</li>
                ))}
              </ul>
              {isOwner && (
                <form action={choosePlanAction} className="space-y-2">
                  <input type="hidden" name="plan" value={p.id} />
                  <input type="hidden" name="interval" value={interval} />
                  {p.extraUserMonthly && (
                    <label className="flex items-center justify-between gap-2 text-sm">
                      Počet uživatelů
                      <Input name="seats" type="number" min={p.includedUsers} max={50} defaultValue={Math.max(p.includedUsers, org.plan === "team" ? org.seats : p.includedUsers)} className="h-10 w-20" />
                    </label>
                  )}
                  <Button className="w-full" variant={p.recommended ? "accent" : "primary"} disabled={!stripeOn || current}>
                    <CreditCard /> {current ? "Váš tarif" : subscribed ? `Přejít na ${p.name}` : `Vybrat ${p.name}`}
                  </Button>
                </form>
              )}
            </Card>
          );
        })}
      </div>

      {/* Jednorázově */}
      <Card className="mt-6">
        <CardTitle>Jednorázově – bez předplatného</CardTitle>
        <p className="mt-1 text-sm text-muted-foreground">
          Pro občasnou práci. Protokol se odečte až při podpisu. Platnost {SINGLE.pack.validityMonths} měsíců od nákupu. Hodí se i jako doplnění, když v tarifu Start dojde měsíční limit.
        </p>
        {isOwner && (
          <div className="mt-4 flex flex-wrap gap-3">
            <form action={buyCreditsAction}>
              <input type="hidden" name="kind" value="single" />
              <Button variant="outline" disabled={!stripeOn}>1 protokol – {formatCzk(SINGLE.perProtocol)}</Button>
            </form>
            <form action={buyCreditsAction}>
              <input type="hidden" name="kind" value="pack" />
              <Button variant="primary" disabled={!stripeOn}>
                {SINGLE.pack.count} protokolů – {formatCzk(SINGLE.pack.price)} ({formatCzk(Math.round(SINGLE.pack.price / SINGLE.pack.count))}/ks)
              </Button>
            </form>
          </div>
        )}
      </Card>

      <p className="mt-6 text-sm text-muted-foreground">
        Platby zpracovává Stripe, údaje o kartě k nám nechodí. Faktury najdete v sekci „Karta, faktury, zrušení“. Předplatné lze kdykoli zrušit
        – platí do konce zaplaceného období, pak účet přejde do režimu jen pro čtení (archiv a PDF zůstanou dostupné).
      </p>
    </>
  );
}
