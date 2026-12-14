import Link from "next/link";
import type { Metadata } from "next";
import { BellRing, Camera, Clock, FileCheck2, FileText, MapPin, PenLine, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { APP, siteUrl } from "@/config/app";
import { PLANS, TRIAL } from "@/config/pricing";
import { templateList } from "@/templates/registry";
import { TemplateIcon } from "@/components/template-icon";
import { PhoneMockup } from "@/components/web/phone-mockup";
import { PricingTable } from "@/components/web/pricing-table";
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
  { icon: Clock, title: `Ušetříte cca ${APP.minutesSavedPerProtocol} minut na protokolu`, text: "Žádné večerní přepisování z papíru do počítače." },
  { icon: BellRing, title: "Zákazníci se vracejí sami", text: "Před další kontrolou dostanou připomínku e-mailem – a zavolají vám." },
  { icon: Smartphone, title: "Jako aplikace v mobilu", text: "Nic neinstalujete z obchodu. Přidáte si ji na plochu a jedete." },
  { icon: ShieldCheck, title: "Data v bezpečí v EU", text: "Databáze a fotky jsou uložené v EU, přístup má jen vaše firma." },
  { icon: FileText, title: "Profesionální PDF", text: "Jednotný vzhled, vaše logo, podpisy a fotky přímo v protokolu." },
  { icon: MapPin, title: "Evidence klientů a zařízení", text: "Příště jen otevřete objekt – přístroje a historie jsou připravené." },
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
      <section className="overflow-hidden bg-gradient-to-b from-primary-50 to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-sm font-semibold text-primary-800 shadow-sm">
              <Sparkles className="size-4 text-accent-600" aria-hidden /> Pro techniky v terénu
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight text-primary-900 sm:text-5xl lg:text-6xl">{APP.tagline}</h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground sm:text-xl">
              Nafoťte, napište pár slov, AI připraví protokol. Vy zkontrolujete, podepíšete a pošlete. Bez papírování večer.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/registrace" className={buttonVariants({ size: "lg" })}>
                Vyzkoušet {TRIAL.days} dní zdarma
              </Link>
              <Link href="#ukazky" className={buttonVariants({ size: "lg", variant: "outline" })}>
                Ukázka protokolu
              </Link>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Bez platební karty · zrušíte kdykoli · ceny bez DPH konečné</p>
          </div>
          <PhoneMockup />
        </div>
      </section>

      {/* Obory */}
      <Section id="obory" title="Pro koho je aplikace" lead="Šablony připravené podle oborů. Vyberte ten svůj.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {templateList().map((t) => (
            <Link key={t.slug} href={`/obory/${t.slug}`} className="group rounded-2xl border bg-white p-5 shadow-sm transition hover:border-primary-500 hover:shadow-md">
              <span className="mb-3 inline-flex size-12 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
                <TemplateIcon name={t.icon} className="size-6" aria-hidden />
              </span>
              <h3 className="font-extrabold text-primary-900 group-hover:underline">{t.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t.short}</p>
            </Link>
          ))}
        </div>
      </Section>

      {/* Jak to funguje */}
      <Section id="jak-to-funguje" className="bg-muted" title="Jak to funguje" lead="Od první fotky po podepsané PDF za pár minut – přímo u zákazníka.">
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl bg-white p-6 shadow-sm">
              <span className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-primary-800 font-extrabold text-white">{i + 1}</span>
                <s.icon className="size-6 text-accent-600" aria-hidden />
              </span>
              <h3 className="mt-4 font-extrabold text-primary-900">{s.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Výhody */}
      <Section title="Proč to technici používají">
        <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b) => (
            <div key={b.title} className="flex gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                <b.icon className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-extrabold text-primary-900">{b.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{b.text}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Ukázky */}
      <Section id="ukazky" className="bg-primary-900 text-white" >
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Podívejte se, jak vypadá hotový protokol</h2>
            <p className="mt-3 text-lg text-primary-100">Ukázková PDF se smyšlenou firmou a zákazníkem. Přesně takové dostane váš zákazník e-mailem.</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {templateList().map((t) => (
              <li key={t.slug}>
                <a href={`/ukazky/${t.slug}.pdf`} target="_blank" rel="noopener" className="flex items-center gap-3 rounded-xl bg-white/10 p-4 font-semibold transition hover:bg-white/20">
                  <FileText className="size-5 shrink-0 text-accent-500" aria-hidden />
                  {t.name}
                  <span className="ml-auto text-xs text-primary-200">PDF</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* Ceník */}
      <Section id="cenik" title="Jednoduchý ceník" lead="Začněte zdarma. Pak si vyberte tarif podle toho, kolik protokolů děláte.">
        <PricingTable />
      </Section>

      {/* FAQ */}
      <Section className="bg-muted" title="Časté dotazy">
        <div className="mx-auto max-w-3xl">
          <Faq items={FAQ} />
        </div>
      </Section>

      {/* CTA */}
      <Section>
        <div className="rounded-3xl bg-accent-600 px-6 py-12 text-center text-white">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Příští protokol už bez papírování</h2>
          <p className="mx-auto mt-3 max-w-xl text-lg text-accent-50">Registrace zabere minutu. První protokol zvládnete ještě dnes.</p>
          <Link href="/registrace" className={buttonVariants({ size: "lg", variant: "outline", className: "mt-7 border-white" })}>
            Vyzkoušet {TRIAL.days} dní zdarma
          </Link>
        </div>
      </Section>
    </>
  );
}
