import Link from "next/link";
import type { Metadata } from "next";
import { BellRing, Building2, ChevronRight, CreditCard, Download, KeyRound, LogOut, Mail, Palette, UserRound, Users } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { signOut } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { switchOrgAction } from "@/lib/actions/team";

export const metadata: Metadata = { title: "Nastavení" };

const SECTIONS = [
  { href: "/app/nastaveni/firma", label: "Firma", icon: Building2, ready: false },
  { href: "/app/nastaveni/uzivatele", label: "Uživatelé a role", icon: Users, ready: true },
  { href: "/app/nastaveni/moje-udaje", label: "Moje údaje a podpis", icon: UserRound, ready: true },
  { href: "/app/nastaveni/pripominky", label: "Připomínky", icon: BellRing, ready: true },
  { href: "/app/nastaveni/vzhled-pdf", label: "Vzhled PDF", icon: Palette, ready: false },
  { href: "/app/nastaveni/emaily", label: "E-maily", icon: Mail, ready: false },
  { href: "/app/nastaveni/predplatne", label: "Předplatné", icon: CreditCard, ready: true },
  { href: "/app/nastaveni/export", label: "Export dat", icon: Download, ready: false },
  { href: "/app/nastaveni/heslo", label: "Změna hesla", icon: KeyRound, ready: true },
];

export default async function NastaveniPage() {
  const { supabase, user, org } = await getAppContext();
  const { data: myOrgs } = await supabase.from("memberships").select("org_id, organizations(name)").eq("user_id", user.id);
  const orgs = (myOrgs ?? []) as unknown as { org_id: string; organizations: { name: string } | null }[];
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
      {orgs.length > 1 && (
        <form action={switchOrgAction} className="mt-6 flex flex-col gap-2 rounded-2xl border bg-white p-5 sm:flex-row sm:items-center">
          <label htmlFor="org_id" className="font-semibold sm:flex-1">Pracujete pro více firem</label>
          <Select id="org_id" name="org_id" defaultValue={org.id} className="sm:w-64">
            {orgs.map((o) => (
              <option key={o.org_id} value={o.org_id}>{o.organizations?.name}</option>
            ))}
          </Select>
          <Button variant="outline">Přepnout</Button>
        </form>
      )}
      <form action={signOut} className="mt-6">
        <Button variant="outline" className="w-full sm:w-auto">
          <LogOut /> Odhlásit se
        </Button>
      </form>
    </>
  );
}
