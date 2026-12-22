import Image from "next/image";
import { cn } from "@/lib/utils";
import { TEMPLATES, type TemplateSlug } from "@/templates/registry";

/** Skutečná první strana ukázkového PDF (obrázky v public/nahledy vznikají z public/ukazky). */
export function Sheet({ slug, className, priority }: { slug: TemplateSlug; className?: string; priority?: boolean }) {
  return (
    <Image
      src={`/nahledy/${slug}.webp`}
      width={910}
      height={1287}
      unoptimized
      priority={priority}
      alt={`Hotový protokol: ${TEMPLATES[slug].name} (ukázka se smyšlenými údaji)`}
      className={cn("h-auto rounded-sm bg-white", className)}
    />
  );
}
