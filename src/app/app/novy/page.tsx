import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { TemplateIcon } from "@/components/template-icon";
import { templateList } from "@/templates/registry";

export const metadata: Metadata = { title: "Nový protokol" };

export default function NovyProtokolPage() {
  return (
    <>
      <PageHeader title="Nový protokol" subtitle="Vyberte, jaký protokol chcete vytvořit." />
      <ul className="grid gap-3 sm:grid-cols-2">
        {templateList().map((t) => (
          <li key={t.slug}>
            <div className="flex min-h-20 items-center gap-4 rounded-2xl border-2 bg-white p-4 opacity-70">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-700">
                <TemplateIcon name={t.icon} className="size-6" />
              </span>
              <span>
                <span className="block font-bold text-primary-900">{t.name}</span>
                <span className="text-sm text-muted-foreground">Připravujeme (fáze {t.order === 1 ? 2 : 3})</span>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
