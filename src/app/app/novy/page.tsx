import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { TemplateIcon } from "@/components/template-icon";
import { templateList } from "@/templates/registry";

export const metadata: Metadata = { title: "Nový protokol" };

export default function NovyProtokolPage() {
  return (
    <>
      <PageHeader title="Nový protokol" subtitle="Vyberte, jaký protokol chcete vytvořit." />
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {templateList().map((t) => {
          const inner = (
            <>
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-700">
                <TemplateIcon name={t.icon} className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-primary-900">{t.name}</span>
                <span className="text-sm text-muted-foreground">{t.available ? t.short : "Připravujeme"}</span>
              </span>
              {t.available && <ChevronRight className="size-5 text-muted-foreground" />}
            </>
          );
          return (
            <li key={t.slug}>
              {t.available ? (
                <Link href={`/app/novy/${t.slug}`} className="flex min-h-20 items-center gap-4 rounded-2xl border-2 bg-white p-4 hover:border-primary-600">
                  {inner}
                </Link>
              ) : (
                <div className="flex min-h-20 items-center gap-4 rounded-2xl border-2 bg-white p-4 opacity-60">{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
