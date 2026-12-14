import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { APP } from "@/config/app";

// Dočasná úvodní stránka – plnohodnotná landing page přijde ve fázi 5.
export default function HomePage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-20 text-center">
      <h1 className="text-4xl font-extrabold tracking-tight text-primary-900 sm:text-5xl">{APP.tagline}</h1>
      <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
        Nafoťte, napište pár slov, AI připraví protokol. Vy zkontrolujete, podepíšete a pošlete. Bez papírování večer.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/registrace" className={buttonVariants({ size: "lg" })}>
          Vyzkoušet 14 dní zdarma
        </Link>
        <Link href="/prihlaseni" className={buttonVariants({ size: "lg", variant: "outline" })}>
          Přihlásit se
        </Link>
      </div>
    </section>
  );
}
