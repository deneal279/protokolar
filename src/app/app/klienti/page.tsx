import Link from "next/link";
import type { Metadata } from "next";
import { Building2, ChevronRight, Plus, Search, UserRound, Users } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { address, searchTerm } from "@/lib/format";

export const metadata: Metadata = { title: "Klienti" };

export default async function KlientiPage({ searchParams }: PageProps<"/app/klienti">) {
  const { supabase } = await getAppContext();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? searchTerm(sp.q) : "";

  let query = supabase
    .from("clients")
    .select("id, kind, name, ico, city, street, zip, sites(count)")
    .order("name")
    .limit(200);
  if (q) query = query.or(`name.ilike.%${q}%,ico.ilike.%${q}%,city.ilike.%${q}%,street.ilike.%${q}%,email.ilike.%${q}%`);
  const { data: clients } = await query;

  // Hledání i podle adresy objektu
  let siteHits: { id: string; name: string; street: string | null; city: string | null; client_id: string }[] = [];
  if (q) {
    const { data } = await supabase
      .from("sites")
      .select("id, name, street, city, client_id")
      .or(`name.ilike.%${q}%,street.ilike.%${q}%,city.ilike.%${q}%`)
      .limit(20);
    siteHits = data ?? [];
  }

  return (
    <>
      <PageHeader
        title="Klienti"
        subtitle="Klienti, objekty a zařízení"
        action={
          <Link href="/app/klienti/novy" className={buttonVariants()}>
            <Plus /> Nový klient
          </Link>
        }
      />
      <form className="relative mb-5" role="search">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input name="q" defaultValue={q} placeholder="Hledat jméno, IČO, adresu…" className="pl-12" aria-label="Hledat klienty" />
      </form>

      {!clients?.length && !siteHits.length ? (
        <EmptyState
          icon={<Users />}
          title={q ? "Nic jsme nenašli" : "Zatím žádní klienti"}
          text={q ? "Zkuste jiné slovo." : "Klienta založíte ručně, nebo rovnou při vytváření protokolu."}
          action={!q && <Link href="/app/klienti/novy" className={buttonVariants()}>Přidat klienta</Link>}
        />
      ) : (
        <div className="space-y-6">
          {siteHits.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-bold text-muted-foreground uppercase">Objekty</h2>
              <ul className="divide-y overflow-hidden rounded-2xl border bg-white">
                {siteHits.map((s) => (
                  <li key={s.id}>
                    <Link href={`/app/objekty/${s.id}`} className="flex min-h-16 items-center gap-4 px-5 py-3 hover:bg-muted">
                      <Building2 className="size-5 text-primary-600" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{s.name}</span>
                        <span className="block truncate text-sm text-muted-foreground">{address(s)}</span>
                      </span>
                      <ChevronRight className="size-5 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {clients && clients.length > 0 && (
            <ul className="divide-y overflow-hidden rounded-2xl border bg-white">
              {clients.map((c) => {
                const count = (c.sites as unknown as { count: number }[])?.[0]?.count ?? 0;
                return (
                  <li key={c.id}>
                    <Link href={`/app/klienti/${c.id}`} className="flex min-h-16 items-center gap-4 px-5 py-3 hover:bg-muted">
                      {c.kind === "company" ? <Building2 className="size-5 text-primary-600" /> : <UserRound className="size-5 text-primary-600" />}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{c.name}</span>
                        <span className="block truncate text-sm text-muted-foreground">
                          {[c.ico && `IČO ${c.ico}`, address(c), `${count} ${count === 1 ? "objekt" : count >= 2 && count <= 4 ? "objekty" : "objektů"}`]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      <ChevronRight className="size-5 text-muted-foreground" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
