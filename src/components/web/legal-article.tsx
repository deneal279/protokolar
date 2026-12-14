import { OPERATOR } from "@/config/legal";

export function LegalArticle({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 leading-relaxed [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-primary-900 [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:space-y-1">
      <h1 className="text-3xl font-extrabold text-primary-900 sm:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Účinné od {OPERATOR.effectiveFrom}</p>
      <p className="mt-4 rounded-xl bg-warn-100 p-4 text-sm text-warn-700">
        Pracovní verze. Před spuštěním doplní provozovatel své údaje a text zkontroluje právník. [OVĚŘIT]
      </p>
      <div className="mt-6">{children}</div>
    </article>
  );
}
