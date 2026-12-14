import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, FileText, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { TRIAL } from "@/config/pricing";
import { TEMPLATES, TEMPLATE_SLUGS, templateList, type TemplateSlug } from "@/templates/registry";
import { TEMPLATE_WEB } from "@/templates/web";
import { TemplateIcon } from "@/components/template-icon";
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
      <section className="bg-gradient-to-b from-primary-50 to-white">
        <div className="mx-auto max-w-4xl px-4 py-14 text-center sm:py-20">
          <span className="mx-auto mb-5 inline-flex size-14 items-center justify-center rounded-2xl bg-accent-50 text-accent-600">
            <TemplateIcon name={t.icon} className="size-7" aria-hidden />
          </span>
          <p className="text-sm font-bold tracking-wide text-accent-700 uppercase">{t.name}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-primary-900 sm:text-5xl">{w.headline}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">{w.intro}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/registrace" className={buttonVariants({ size: "lg" })}>
              Vyzkoušet {TRIAL.days} dní zdarma
            </Link>
            <a href={`/ukazky/${slug}.pdf`} target="_blank" rel="noopener" className={buttonVariants({ size: "lg", variant: "outline" })}>
              <FileText aria-hidden /> Ukázka PDF
            </a>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{w.audience}</p>
        </div>
      </section>

      <Section>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border bg-white p-6">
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
          <div className="rounded-2xl border-2 border-ok-600 bg-ok-50 p-6">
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
        <div className="grid gap-5 sm:grid-cols-2">
          {w.features.map((f) => (
            <div key={f.title} className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="font-extrabold text-primary-900">{f.title}</h3>
              <p className="mt-1 text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Časté dotazy">
        <div className="mx-auto max-w-3xl">
          <Faq items={w.faq} />
        </div>
      </Section>

      <Section className="bg-muted" title="Ceník" lead="Stejný pro všechny obory. Všech 5 šablon je v ceně.">
        <PricingTable />
      </Section>

      <Section title="Další obory">
        <div className="flex flex-wrap justify-center gap-3">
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
