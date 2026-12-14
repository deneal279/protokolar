import { cn } from "@/lib/utils";

export function Section({ id, className, title, lead, children }: { id?: string; className?: string; title?: string; lead?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("scroll-mt-20 py-16 sm:py-20", className)}>
      <div className="mx-auto max-w-6xl px-4">
        {title && <h2 className="text-center text-3xl font-extrabold tracking-tight text-primary-900 sm:text-4xl">{title}</h2>}
        {lead && <p className="mx-auto mt-3 max-w-2xl text-center text-lg text-muted-foreground">{lead}</p>}
        <div className={title ? "mt-10" : ""}>{children}</div>
      </div>
    </section>
  );
}
