import type { Metadata } from "next";
import { BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { unsubscribeRemindersAction } from "@/lib/actions/unsubscribe";

export const metadata: Metadata = { title: "Odhlášení připomínek", robots: { index: false } };

export default async function OdhlasitPage({ searchParams }: PageProps<"/pripominky/odhlasit">) {
  const sp = await searchParams;
  const c = typeof sp.c === "string" ? sp.c : "";
  const t = typeof sp.t === "string" ? sp.t : "";
  return (
    <section className="mx-auto max-w-lg px-4 py-20 text-center">
      <BellOff className="mx-auto size-12 text-primary-600" aria-hidden />
      {sp.stav === "ok" ? (
        <>
          <h1 className="mt-4 text-2xl font-extrabold text-primary-900">Hotovo</h1>
          <p className="mt-2 text-muted-foreground">Připomínky dalších kontrol vám už posílat nebudeme. Protokoly od technika budete dostávat dál.</p>
        </>
      ) : sp.stav === "chyba" || !c || !t ? (
        <>
          <h1 className="mt-4 text-2xl font-extrabold text-primary-900">Odkaz není platný</h1>
          <p className="mt-2 text-muted-foreground">Zkuste prosím odkaz z e-mailu otevřít znovu, nebo odpovězte na e-mail a technik připomínky vypne ručně.</p>
        </>
      ) : (
        <>
          <h1 className="mt-4 text-2xl font-extrabold text-primary-900">Nechcete dostávat připomínky?</h1>
          <p className="mt-2 text-muted-foreground">Přestaneme vám posílat upozornění na blížící se termíny kontrol.</p>
          <form action={unsubscribeRemindersAction} className="mt-6">
            <input type="hidden" name="c" value={c} />
            <input type="hidden" name="t" value={t} />
            <Button size="lg">Odhlásit připomínky</Button>
          </form>
        </>
      )}
    </section>
  );
}
