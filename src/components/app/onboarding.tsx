import Link from "next/link";
import { Check, ChevronRight, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { createDemoAction, deleteDemoAction, finishOnboardingAction } from "@/lib/actions/demo";
import { cn } from "@/lib/utils";

type Step = { done: boolean; title: string; text: string; href?: string; action?: () => Promise<void>; cta: string };

/** Úvodní průvodce pro nový účet (zobrazí se majiteli, dokud ho neskryje). */
export function Onboarding({ company, signature, demo, realProtocol }: { company: boolean; signature: boolean; demo: boolean; realProtocol: boolean }) {
  const steps: Step[] = [
    { done: demo, title: "Vyzkoušejte si ukázku", text: "Smyšlený zákazník a 6 hasicích přístrojů. Projdete si celý protokol až po PDF – nic se nepočítá.", action: createDemoAction, cta: "Otevřít ukázku" },
    { done: company, title: "Doplňte údaje firmy a logo", text: "Stačí IČO, zbytek načteme z ARES. Tisknou se na každý protokol.", href: "/app/nastaveni/firma", cta: "Vyplnit" },
    { done: signature, title: "Uložte si podpis a osvědčení", text: "Podpis pak nemusíte kreslit u každého protokolu.", href: "/app/nastaveni/moje-udaje", cta: "Nastavit" },
    { done: realProtocol, title: "Udělejte první skutečný protokol", text: "U zákazníka: fotka, pár slov, podpis – hotovo.", href: "/app/novy", cta: "Začít" },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  return (
    <Card className="border-2 border-accent-100">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-primary-900">
            <Sparkles className="size-5 text-accent-600" aria-hidden /> Začínáme
          </h2>
          <p className="text-sm text-muted-foreground">Hotovo {doneCount} ze {steps.length} kroků</p>
        </div>
        <form action={finishOnboardingAction}>
          <Button variant="ghost" size="sm">Skrýt</Button>
        </form>
      </div>
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full rounded-full bg-accent-600" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
      </div>
      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li key={s.title} className={cn("flex items-center gap-3 rounded-xl p-3", s.done ? "bg-ok-50" : "bg-muted")}>
            <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold", s.done ? "bg-ok-600 text-white" : "bg-white text-primary-800")}>
              {s.done ? <Check className="size-4" aria-label="Hotovo" /> : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn("font-semibold", s.done && "text-muted-foreground line-through")}>{s.title}</p>
              {!s.done && <p className="text-sm text-muted-foreground">{s.text}</p>}
            </div>
            {!s.done &&
              (s.action ? (
                <form action={s.action}>
                  <Button size="sm">{s.cta}</Button>
                </form>
              ) : (
                <Link href={s.href!} className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl px-3 text-sm font-bold text-primary-800 hover:bg-white">
                  {s.cta} <ChevronRight className="size-4" aria-hidden />
                </Link>
              ))}
          </li>
        ))}
      </ol>
      {demo && (
        <form action={deleteDemoAction} className="mt-3">
          <Button variant="ghost" size="sm" className="text-muted-foreground">Smazat ukázková data</Button>
        </form>
      )}
    </Card>
  );
}
