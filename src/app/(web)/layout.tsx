import Link from "next/link";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { APP } from "@/config/app";
import { templateList } from "@/templates/registry";

export default function WebLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="sticky top-0 z-30 bg-primary-900 text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Logo light />
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Hlavní menu">
            <Link href="/#obory" className="hidden px-3 text-sm font-semibold text-primary-100 hover:text-white md:block">Obory</Link>
            <Link href="/#jak-to-funguje" className="hidden px-3 text-sm font-semibold text-primary-100 hover:text-white md:block">Jak to funguje</Link>
            <Link href="/aplikace" className="hidden px-3 text-sm font-semibold text-primary-100 hover:text-white md:block">Do telefonu</Link>
            <Link href="/cenik" className="hidden px-3 text-sm font-semibold text-primary-100 hover:text-white sm:block">Ceník</Link>
            <Link href="/prihlaseni" className={buttonVariants({ variant: "ghost", size: "sm", className: "px-2 text-white hover:bg-white/10 sm:px-4" })}>
              Přihlásit
            </Link>
            <Link href="/registrace" className={buttonVariants({ size: "sm", className: "px-3 sm:px-4" })}>
              <span className="sm:hidden">Zdarma</span>
              <span className="hidden sm:inline">Vyzkoušet zdarma</span>
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-primary-900 py-12 text-sm text-primary-100">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo light />
            <p className="mt-3 text-primary-200">{APP.tagline}</p>
          </div>
          <nav aria-label="Obory">
            <p className="mb-3 font-bold text-white">Obory</p>
            <ul className="space-y-2">
              {templateList().map((t) => (
                <li key={t.slug}><Link href={`/obory/${t.slug}`} className="hover:underline">{t.name}</Link></li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Služba">
            <p className="mb-3 font-bold text-white">Služba</p>
            <ul className="space-y-2">
              <li><Link href="/cenik" className="hover:underline">Ceník</Link></li>
              <li><Link href="/aplikace" className="hover:underline">Aplikace do telefonu</Link></li>
              <li><Link href="/registrace" className="hover:underline">Registrace</Link></li>
              <li><Link href="/prihlaseni" className="hover:underline">Přihlášení</Link></li>
            </ul>
          </nav>
          <nav aria-label="Informace">
            <p className="mb-3 font-bold text-white">Informace</p>
            <ul className="space-y-2">
              <li><Link href="/obchodni-podminky" className="hover:underline">Obchodní podmínky</Link></li>
              <li><Link href="/ochrana-osobnich-udaju" className="hover:underline">Ochrana osobních údajů</Link></li>
              <li><a href={`mailto:${APP.contactEmail}`} className="hover:underline">{APP.contactEmail}</a></li>
            </ul>
          </nav>
        </div>
        <p className="mx-auto mt-10 max-w-6xl px-4 text-primary-200">© {new Date().getFullYear()} {APP.name} · Nejsme plátci DPH.</p>
      </footer>
    </>
  );
}
