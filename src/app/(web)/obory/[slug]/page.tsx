import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, FileText, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { TRIAL } from "@/config/pricing";
import { TEMPLATES, TEMPLATE_SLUGS, templateList, type TemplateSlug } from "@/templates/registry";
import { TEMPLATE_WEB } from "@/templates/web";
import { TemplateIcon } from "@/components/template-icon";
import { Sheet } from "@/components/web/sheet";
import { Section } from "@/components/web/section";
import { Faq, FaqJsonLd } from "@/components/web/faq";
import { PricingTable } from "@/components/web/pricing-table";

export const dynamicParams = false;
export function generateStaticParams() {
  return TEMPLATE_SLUGS.map((slug) => ({ slug }));
}

const isSlug = (s: string): s is TemplateSlug => (TEMPLATE_SLUGS as readonly string[]).includes(s);

export async function generateMetadata({ params }: PageProps<"/obory/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) return {};
  const w = TEMPLATE_WEB[slug];
  return { title: w.seoTitle, description: w.seoDescription, alternates: { canonical: `/obory/${slug}` } };
}

export default async function OborPage({ params }: PageProps<"/obory/[slug]">) {
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  const t = TEMPLATES[slug];
  const w = TEMPLATE_WEB[slug];

  return (
    <>
      <FaqJsonLd items={w.faq} />
      <section className="overflow-hidden bg-primary-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-10 sm:pt-16 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          <div className="lg:pt-6 lg:pb-20">
            <p className="flex items-center gap-2 font-semibold text-primary-200">
              <TemplateIcon name={t.icon} className="size-5" aria-hidden /> {t.name}
            </p>
            <h1 className="mt-3 text-4xl leading-[1.1] font-bold sm:text-5xl">{w.headline}</h1>
            <p className="mt-5 max-w-xl text-lg text-primary-100">{w.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/registrace" className={buttonVariants({ size: "lg" })}>
                Vyzkoušet {TRIAL.days} dní zdarma
              </Link>
              <a href={`/ukazky/${slug}.pdf`} target="_blank" rel="noopener" className={buttonVariants({ size: "lg", variant: "ghost", className: "px-0 text-white hover:bg-white/10 sm:px-4" })}>
                <FileText aria-hidden /> Ukázka PDF
              </a>
            </div>
            <p className="mt-4 text-primary-200">{w.audience}</p>
          </div>
          <div className="h-64 sm:h-96 lg:h-[520px]">
            <Sheet slug={slug} priority className="mx-auto w-full max-w-md" />
          </div>
        </div>
      </section>

      <Section>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div className="border-t-2 border-border pt-5">
            <h2 className="text-xl font-extrabold text-primary-900">Dnes</h2>
            <ul className="mt-4 space-y-3">
              {w.pains.map((p) => (
                <li key={p} className="flex gap-3">
                  <X className="mt-0.5 size-5 shrink-0 text-danger-600" aria-hidden />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t-2 border-primary-900 pt-5">
            <h2 className="text-xl font-extrabold text-primary-900">S aplikací</h2>
            <ul className="mt-4 space-y-3">
              <li className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-ok-600" aria-hidden />Protokol hotový a podepsaný přímo na místě.</li>
              <li className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-ok-600" aria-hidden />Zákazník má PDF v e-mailu dřív, než odjedete.</li>
              <li className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-ok-600" aria-hidden />Vše dohledatelné v archivu podle klienta i data.</li>
            </ul>
          </div>
        </div>
      </Section>

      <Section className="bg-muted" title={`Co umí šablona ${t.name.toLowerCase()}`}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {w.features.map((f) => (
            <div key={f.title} className="border-t pt-5">
              <h3 className="font-extrabold text-primary-900">{f.title}</h3>
              <p className="mt-1 text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Časté dotazy">
        <Faq items={w.faq} />
      </Section>

      <Section className="bg-muted" title="Ceník" lead="Stejný pro všechny obory. Všech 5 šablon je v ceně.">
        <PricingTable />
      </Section>

      <Section title="Další obory">
        <div className="-ml-5 flex flex-wrap gap-1">
          {templateList()
            .filter((o) => o.slug !== slug)
            .map((o) => (
              <Link key={o.slug} href={`/obory/${o.slug}`} className={buttonVariants({ variant: "ghost" })}>
                <TemplateIcon name={o.icon} aria-hidden /> {o.name}
              </Link>
            ))}
        </div>
      </Section>
    </>
  );
}
