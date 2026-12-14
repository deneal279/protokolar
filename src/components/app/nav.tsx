"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Archive, CalendarDays, LayoutDashboard, Plus, Settings, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/logo";

const ITEMS = [
  { href: "/app", label: "Přehled", icon: LayoutDashboard },
  { href: "/app/zakazky", label: "Zakázky", icon: CalendarDays },
  { href: "/app/klienti", label: "Klienti", icon: Users },
  { href: "/app/archiv", label: "Archiv", icon: Archive },
] as const;

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));
}

/** Levý panel na počítači */
export function Sidebar({ orgName }: { orgName: string }) {
  const isActive = useActive();
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-primary-900 px-4 py-6 text-white lg:flex">
      <Logo href="/app" light className="px-2" />
      <p className="mt-2 truncate px-2 text-sm text-primary-200" title={orgName}>
        {orgName}
      </p>
      <Link
        href="/app/novy"
        className="mt-6 flex h-12 items-center justify-center gap-2 rounded-xl bg-accent-600 font-semibold hover:bg-accent-700"
      >
        <Plus className="size-5" /> Nový protokol
      </Link>
      <nav className="mt-6 flex flex-1 flex-col gap-1" aria-label="Hlavní menu">
        {[...ITEMS, { href: "/app/nastaveni", label: "Nastavení", icon: Settings }].map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex h-12 items-center gap-3 rounded-xl px-3 font-medium text-primary-100 hover:bg-white/10",
              isActive(href) && "bg-white/15 text-white",
            )}
          >
            <Icon className="size-5" /> {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

/** Horní lišta na mobilu */
export function MobileTopBar({ initials }: { initials: string }) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-white/95 px-4 backdrop-blur lg:hidden">
      <Logo href="/app" />
      <Link
        href="/app/nastaveni"
        aria-label="Nastavení"
        className="grid size-10 place-items-center rounded-full bg-primary-800 text-sm font-bold text-white"
      >
        {initials}
      </Link>
    </header>
  );
}

/** Spodní lišta na mobilu s plovoucím tlačítkem */
export function MobileBottomBar() {
  const isActive = useActive();
  const [a, b, c, d] = ITEMS;
  const item = ({ href, label, icon: Icon }: (typeof ITEMS)[number]) => (
    <Link
      key={href}
      href={href}
      aria-current={isActive(href) ? "page" : undefined}
      className={cn(
        "flex h-16 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground",
        isActive(href) && "text-primary-800",
      )}
    >
      <Icon className={cn("size-6", isActive(href) && "stroke-[2.5]")} />
      {label}
    </Link>
  );
  return (
    <nav
      aria-label="Hlavní menu"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t bg-white lg:hidden"
    >
      <div className="flex items-end">
        {item(a)}
        {item(b)}
        <div className="flex flex-1 justify-center">
          <Link
            href="/app/novy"
            aria-label="Nový protokol"
            className="-mt-7 grid size-16 place-items-center rounded-full bg-accent-600 text-white shadow-lg ring-4 ring-white active:bg-accent-700"
          >
            <Plus className="size-8" />
          </Link>
        </div>
        {item(c)}
        {item(d)}
      </div>
    </nav>
  );
}
