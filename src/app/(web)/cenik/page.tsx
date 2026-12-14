import type { Metadata } from "next";
import { PricingTable } from "@/components/web/pricing-table";
import { Section } from "@/components/web/section";
import { Faq, FaqJsonLd } from "@/components/web/faq";
import { PAST_DUE_GRACE_DAYS, PLANS, SINGLE, TRIAL, formatCzk } from "@/config/pricing";

export const metadata: Metadata = {
  title: "Ceník",
  description: `Zkušební verze ${TRIAL.days} dní zdarma. Tarify od ${formatCzk(PLANS.start.monthly!)} měsíčně nebo ${formatCzk(SINGLE.perProtocol)} za protokol. Nejsme plátci DPH.`,
  alternates: { canonical: "/cenik" },
};

const FAQ = [
  { q: "Co se stane po skončení zkušební verze?", a: `Po ${TRIAL.days} dnech nebo ${TRIAL.protocolLimit} protokolech (co nastane dřív) přejde účet do režimu jen pro čtení. Protokoly si dál prohlédnete a stáhnete, nové vytvoříte po výběru tarifu nebo nákupu protokolů.` },
  { q: "Jak se počítá protokol?", a: "Do limitu tarifu se počítá každý založený protokol. Opravená verze existujícího protokolu ani ukázkové protokoly se nepočítají. Zakoupené protokoly se odečítají až při podpisu." },
  { q: "Co když v tarifu Start vyčerpám 30 protokolů?", a: `Můžete přejít na Profi (rozdíl se dorovná), nebo dokoupit jednotlivé protokoly po ${formatCzk(SINGLE.perProtocol)}.` },
  { q: "Co znamená férové využití u tarifu Profi?", a: `Profi je bez limitu. Pokud měsíčně podepíšete víc než ${PLANS.profi.fairUse} protokolů, ozveme se a domluvíme se – nic se automaticky nedoúčtuje.` },
  { q: "Jak se platí?", a: "Kartou přes platební bránu Stripe. Faktury najdete v aplikaci. Roční platba = 10 měsíců, 2 měsíce máte zdarma." },
  { q: "Co když platba neprojde?", a: `Účet funguje ještě ${PAST_DUE_GRACE_DAYS} dní, mezitím stačí v aplikaci aktualizovat kartu.` },
  { q: "Jsou ceny s DPH?", a: "Nejsme plátci DPH, ceny jsou konečné." },
];

export default function CenikPage() {
  return (
    <>
      <FaqJsonLd items={FAQ} />
      <Section className="bg-gradient-to-b from-primary-50 to-white">
        <h1 className="text-center text-4xl font-extrabold tracking-tight text-primary-900 sm:text-5xl">Ceník</h1>
        <p className="mx-auto mt-3 mb-10 max-w-2xl text-center text-lg text-muted-foreground">
          Začněte zdarma. Všech 5 oborových šablon je v ceně každého tarifu.
        </p>
        <PricingTable />
      </Section>
      <Section title="Otázky k platbám">
        <div className="mx-auto max-w-3xl">
          <Faq items={FAQ} />
        </div>
      </Section>
    </>
  );
}
