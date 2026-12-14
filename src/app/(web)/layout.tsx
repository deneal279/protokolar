import Link from "next/link";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { APP } from "@/config/app";

export default function WebLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo />
          <nav className="flex items-center gap-2">
            <Link href="/prihlaseni" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              Přihlásit
            </Link>
            <Link href="/registrace" className={buttonVariants({ size: "sm" })}>
              Vyzkoušet zdarma
            </Link>
          </nav>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="border-t bg-primary-900 py-10 text-sm text-primary-100">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-4">
          <p>© {new Date().getFullYear()} {APP.name}</p>
          <nav className="flex flex-wrap gap-4">
            <Link href="/obchodni-podminky" className="hover:underline">Obchodní podmínky</Link>
            <Link href="/ochrana-osobnich-udaju" className="hover:underline">Ochrana osobních údajů</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
