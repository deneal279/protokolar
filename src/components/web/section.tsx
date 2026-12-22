import { cn } from "@/lib/utils";

export function Section({ id, className, title, lead, children }: { id?: string; className?: string; title?: string; lead?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("scroll-mt-16 py-14 sm:py-24", className)}>
      <div className="mx-auto max-w-6xl px-4">
        {title && <h2 className="max-w-3xl text-3xl font-bold text-primary-900 sm:text-4xl">{title}</h2>}
        {lead && <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{lead}</p>}
        <div className={title ? "mt-8 sm:mt-10" : ""}>{children}</div>
      </div>
    </section>
  );
}
