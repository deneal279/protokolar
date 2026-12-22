import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Camera, FileCheck2, PenLine, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { APP, siteUrl } from "@/config/app";
import { PLANS, TRIAL } from "@/config/pricing";
import { templateList } from "@/templates/registry";
import { TemplateIcon } from "@/components/template-icon";
import { PhoneMockup } from "@/components/web/phone-mockup";
import { PricingTable } from "@/components/web/pricing-table";
import { InstallGuide } from "@/components/pwa/install-guide";
import { InstallQr } from "@/components/pwa/install-qr";
import { Sheet } from "@/components/web/sheet";
import { Section } from "@/components/web/section";
import { Faq, FaqJsonLd } from "@/components/web/faq";

export const metadata: Metadata = {
  title: { absolute: `${APP.name} – protokoly a revize v mobilu s pomocí AI` },
  description:
    "Protokoly o kontrolách přímo na místě: fotka, pár slov, AI vyplní, podpis prstem, PDF e-mailem. Hasicí přístroje, kotle, kominíci, předávací protokoly, přejímky.",
  alternates: { canonical: "/" },
};

const STEPS = [
  { icon: Camera, title: "Nafoťte a napište pár slov", text: "Štítek, závadu, místnost. Poznámky můžete i nadiktovat." },
  { icon: Sparkles, title: "AI vyplní protokol", text: "Přečte štítky a z poznámek napíše odborný popis. Nic nevymýšlí – co neví, nechá prázdné." },
  { icon: PenLine, title: "Zkontrolujete a podepíšete", text: "Vše upravíte. Vy i zákazník podepíšete prstem na displeji." },
  { icon: FileCheck2, title: "PDF odejde zákazníkovi", text: "Zákazník má protokol v e-mailu dřív, než odjedete. Vy ho máte v archivu." },
];

const BENEFITS = [
  { title: `Ušetříte cca ${APP.minutesSavedPerProtocol} minut na protokolu`, text: "Žádné večerní přepisování z papíru do počítače." },
  { title: "Zákazníci se vracejí sami", text: "Před další kontrolou dostanou připomínku e-mailem – a zavolají vám." },
  { title: "Méně telefonování", text: "Zákazník dostane e-mail s termínem i pozvánku do kalendáře." },
  { title: "Data v bezpečí v EU", text: "Databáze a fotky jsou uložené v EU, přístup má jen vaše firma." },
  { title: "Profesionální PDF", text: "Jednotný vzhled, vaše logo, podpisy a fotky přímo v protokolu." },
  { title: "Evidence klientů a zařízení", text: "Příště jen otevřete objekt – přístroje a historie jsou připravené." },
];

const FAQ = [
  { q: "Co když AI udělá chybu?", a: "AI jen navrhuje. Každý údaj vidíte a můžete upravit, protokol podepisujete vy. Co AI z fotky nepřečte, nechá prázdné – nic si nedomýšlí." },
  { q: "Musím něco instalovat?", a: "Ne. Aplikace běží v prohlížeči v mobilu, tabletu i počítači. V mobilu si ji jedním klikem přidáte na plochu a otevírá se jako běžná aplikace." },
  { q: "Funguje to bez signálu?", a: "Rozepsaný protokol se průběžně ukládá do telefonu, takže o nic nepřijdete. Pro AI návrhy a odeslání e-mailu je potřeba připojení." },
  { q: "Kolik stojí zkušební verze?", a: `Nic. ${TRIAL.days} dní nebo ${TRIAL.protocolLimit} protokolů zdarma, bez zadání platební karty. Pak si vyberete tarif, nebo zaplatíte jen jednotlivé protokoly.` },
  { q: "Můžu kdykoli zrušit?", a: "Ano, jedním klikem. Předplatné platí do konce zaplaceného období. Archiv protokolů vám zůstane ke stažení." },
  { q: "Jsou ceny s DPH?", a: "Nejsme plátci DPH, uvedené ceny jsou konečné." },
];

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: APP.name,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web, Android, iOS",
    url: siteUrl(),
    offers: Object.values(PLANS).map((p) => ({ "@type": "Offer", name: p.name, price: p.monthly, priceCurrency: "CZK" })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <FaqJsonLd items={FAQ} />

      {/* Hero */}
      <section className="overflow-hidden bg-primary-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 pt-10 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-8">
          <div className="lg:pt-10 lg:pb-24">
            <h1 className="text-4xl leading-[1.08] font-bold sm:text-5xl lg:text-6xl">{APP.tagline}</h1>
            <p className="mt-5 max-w-xl text-lg text-primary-100">
              Nafoťte, napište pár slov, AI připraví protokol. Vy zkontrolujete, podepíšete a pošlete. Bez papírování večer.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/registrace" className={buttonVariants({ size: "lg" })}>
                Vyzkoušet {TRIAL.days} dní zdarma
              </Link>
              <Link href="#jak-to-funguje" className={buttonVariants({ size: "lg", variant: "ghost", className: "px-0 text-white hover:bg-white/10 sm:px-4" })}>
                Podívat se, jak to funguje
              </Link>
            </div>
            <p className="mt-4 text-primary-200">Bez platební karty. V mobilu i na počítači, bez App Storu a Google Play.</p>
          </div>
          <div className="relative mx-auto h-[380px] w-full max-w-[520px] sm:h-[500px] lg:h-auto lg:min-h-[600px]">
            <Sheet slug="hasicske-pristroje" priority className="absolute top-0 right-0 w-[78%]" />
            <div className="absolute top-16 left-0 origin-top-left scale-[.82] sm:top-24 sm:scale-100">
              <PhoneMockup />
            </div>
          </div>
        </div>
      </section>

      {/* Obory */}
      <Section id="obory" title="Pět oborů, jedna aplikace" lead="Každý obor má vlastní šablonu protokolu. Vyberte ten svůj.">
        <ul className="border-t">
          {templateList().map((t) => (
            <li key={t.slug} className="border-b">
              <Link href={`/obory/${t.slug}`} className="group flex items-center gap-4 py-5 sm:gap-6">
                <TemplateIcon name={t.icon} className="size-7 shrink-0 text-primary-700" aria-hidden />
                <span className="flex-1 sm:grid sm:grid-cols-[1fr_1.4fr] sm:items-baseline sm:gap-6">
                  <span className="block text-xl font-bold text-primary-900 group-hover:underline">{t.name}</span>
                  <span className="mt-1 block text-muted-foreground sm:mt-0">{t.short}</span>
                </span>
                <ArrowRight className="size-5 shrink-0 text-accent-600" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {/* Jak to funguje */}
      <Section id="jak-to-funguje" className="bg-muted" title="Od první fotky k podepsanému PDF ještě u zákazníka">
        <ol className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.title} className="border-t-2 border-primary-900 pt-5">
              <s.icon className="size-7 text-accent-600" aria-hidden />
              <h3 className="mt-4 text-lg font-bold text-primary-900">{s.title}</h3>
              <p className="mt-1 text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Ukázky */}
      <Section id="ukazky" title="Takhle vypadá hotový protokol" lead="Klepněte a otevřete celé PDF. Firma i zákazník jsou smyšlení, vzhled je skutečný.">
        <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 lg:mx-0 lg:grid lg:grid-cols-5 lg:px-0">
          {templateList().map((t) => (
            <li key={t.slug} className="w-52 shrink-0 snap-start lg:w-auto">
              <a href={`/ukazky/${t.slug}.pdf`} target="_blank" rel="noopener" className="group block">
                <Sheet slug={t.slug} className="w-full border transition-colors group-hover:border-primary-700" />
                <span className="mt-3 block font-bold text-primary-900 group-hover:underline">{t.name}</span>
              </a>
            </li>
          ))}
        </ul>
      </Section>

      {/* Do telefonu */}
      <section id="do-telefonu" className="scroll-mt-16 bg-primary-900 py-14 text-white sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">Do iPhonu i Androidu přímo z webu</h2>
            <p className="mt-4 max-w-lg text-lg text-primary-100">
              Žádný App Store ani Google Play. Přidáte si ikonu na plochu, aplikace se otevírá na celou obrazovku a je vždy aktuální.
            </p>
            <InstallQr />
          </div>
          <InstallGuide />
        </div>
      </section>

      {/* Výhody */}
      <Section title="Co vám to přinese">
        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b) => (
            <div key={b.title}>
              <dt className="text-lg font-bold text-primary-900">{b.title}</dt>
              <dd className="mt-1 text-muted-foreground">{b.text}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {/* Ceník */}
      <Section id="cenik" title="Jednoduchý ceník" lead="Začněte zdarma. Pak si vyberte tarif podle toho, kolik protokolů děláte.">
        <PricingTable />
      </Section>

      {/* FAQ */}
      <Section className="bg-muted" title="Časté dotazy">
        <Faq items={FAQ} />
      </Section>

      {/* CTA */}
      <section className="bg-accent-600 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">Příští protokol už bez papírování</h2>
            <p className="mt-2 text-lg">Registrace zabere minutu. První protokol zvládnete ještě dnes.</p>
          </div>
          <Link href="/registrace" className={buttonVariants({ size: "lg", variant: "outline", className: "border-white" })}>
            Vyzkoušet {TRIAL.days} dní zdarma
          </Link>
        </div>
      </section>
    </>
  );
}
