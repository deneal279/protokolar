import Link from "next/link";
import type { Metadata } from "next";
import { BellRing, Building2, ChevronRight, CreditCard, Download, KeyRound, LogOut, Mail, Palette, UserRound, Users } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { signOut } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Nastavení" };

const SECTIONS = [
  { href: "/app/nastaveni/firma", label: "Firma", icon: Building2, ready: false },
  { href: "/app/nastaveni/uzivatele", label: "Uživatelé a role", icon: Users, ready: false },
  { href: "/app/nastaveni/moje-udaje", label: "Moje údaje a podpis", icon: UserRound, ready: true },
  { href: "/app/nastaveni/pripominky", label: "Připomínky", icon: BellRing, ready: true },
  { href: "/app/nastaveni/vzhled-pdf", label: "Vzhled PDF", icon: Palette, ready: false },
  { href: "/app/nastaveni/emaily", label: "E-maily", icon: Mail, ready: false },
  { href: "/app/nastaveni/predplatne", label: "Předplatné", icon: CreditCard, ready: true },
  { href: "/app/nastaveni/export", label: "Export dat", icon: Download, ready: false },
  { href: "/app/nastaveni/heslo", label: "Změna hesla", icon: KeyRound, ready: true },
];

export default async function NastaveniPage() {
  const { user, org } = await getAppContext();
  return (
    <>
      <PageHeader title="Nastavení" subtitle={`${user.email} · ${org.name}`} />
      <ul className="divide-y overflow-hidden rounded-2xl border bg-white">
        {SECTIONS.map(({ href, label, icon: Icon, ready }) => (
          <li key={href}>
            {ready ? (
              <Link href={href} className="flex h-16 items-center gap-4 px-5 font-semibold hover:bg-muted">
                <Icon className="size-5 text-primary-600" />
                <span className="flex-1">{label}</span>
                <ChevronRight className="size-5 text-muted-foreground" />
              </Link>
            ) : (
              <div className="flex h-16 items-center gap-4 px-5 font-semibold text-muted-foreground">
                <Icon className="size-5" />
                <span className="flex-1">{label}</span>
                <span className="text-xs font-normal">připravujeme</span>
              </div>
            )}
          </li>
        ))}
      </ul>
      <form action={signOut} className="mt-6">
        <Button variant="outline" className="w-full sm:w-auto">
          <LogOut /> Odhlásit se
        </Button>
      </form>
    </>
  );
}
