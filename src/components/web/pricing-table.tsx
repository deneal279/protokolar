import Link from "next/link";
import { Check } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PLANS, SINGLE, TRIAL, YEARLY_MONTHS_PAID, formatCzk, yearlyPrice } from "@/config/pricing";
import { cn } from "@/lib/utils";

/** Veřejný ceník – čte jen ze src/config/pricing.ts. */
export function PricingTable() {
  return (
    <>
      <div className="grid gap-5 lg:grid-cols-3">
        {Object.values(PLANS).map((p) => (
          <div key={p.id} className={cn("relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm", p.recommended && "border-2 border-accent-600 shadow-lg")}>
            {p.recommended && (
              <span className="absolute -top-3 left-6 rounded-full bg-accent-600 px-3 py-0.5 text-xs font-bold text-white">Nejoblíbenější</span>
            )}
            <h3 className="text-xl font-extrabold text-primary-900">{p.name}</h3>
            <p className="text-sm text-muted-foreground">{p.audience}</p>
            <p className="mt-4 text-4xl font-extrabold text-primary-900">
              {formatCzk(p.monthly!)}
              <span className="text-base font-semibold text-muted-foreground"> / měsíc</span>
            </p>
            <p className="text-sm text-muted-foreground">
              nebo {formatCzk(yearlyPrice(p.monthly!))} ročně ({12 - YEARLY_MONTHS_PAID} měsíce zdarma)
            </p>
            <ul className="my-6 flex-1 space-y-2 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-ok-600" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
            <Link href="/registrace" className={buttonVariants({ variant: p.recommended ? "accent" : "outline", className: "w-full" })}>
              Vyzkoušet {TRIAL.days} dní zdarma
            </Link>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl border bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-extrabold text-primary-900">Jen občas? Plaťte za protokol.</h3>
          <p className="text-sm text-muted-foreground">
            {formatCzk(SINGLE.perProtocol)} za protokol, nebo balíček {SINGLE.pack.count} protokolů za {formatCzk(SINGLE.pack.price)}. Platnost{" "}
            {SINGLE.pack.validityMonths} měsíců, bez předplatného.
          </p>
        </div>
        <Link href="/registrace" className={buttonVariants({ variant: "outline" })}>
          Začít zdarma
        </Link>
      </div>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Zkušební verze: {TRIAL.days} dní nebo {TRIAL.protocolLimit} protokolů, co nastane dřív. Bez platební karty. Ceny jsou konečné – nejsme plátci DPH.
      </p>
    </>
  );
}
