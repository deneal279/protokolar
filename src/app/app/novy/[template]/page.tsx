import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Building2, Play, Search } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ClientForm } from "@/components/clients/client-form";
import { startProtocolAction } from "@/lib/actions/protocols";
import { checkCanStartProtocol } from "@/lib/limits";
import { address, searchTerm } from "@/lib/format";
import { getTemplate } from "@/templates";

const ERRORS: Record<string, string> = {
  objekt: "Objekt se nepodařilo najít.",
  ulozeni: "Protokol se nepodařilo založit. Zkuste to prosím znovu.",
};

type SiteRow = { id: string; name: string; street: string | null; city: string | null; zip: string | null; clients: { name: string } | null };

export default async function VyberObjektuPage({ params, searchParams }: PageProps<"/app/novy/[template]">) {
  const { template } = await params;
  const sp = await searchParams;
  const tpl = getTemplate(template);
  if (!tpl) notFound();
  const { supabase, org, access } = await getAppContext();
  const check = await checkCanStartProtocol(supabase, org, access);
  if (!check.ok) redirect("/app/nastaveni/predplatne?limit=1");

  const q = typeof sp.q === "string" ? searchTerm(sp.q) : "";
  const preselected = typeof sp.objekt === "string" ? sp.objekt : null;
  const error = typeof sp.chyba === "string" ? ERRORS[sp.chyba] : null;

  let query = supabase.from("sites").select("id, name, street, city, zip, clients(name)").order("updated_at", { ascending: false }).limit(q ? 30 : 8);
  if (q) query = query.or(`name.ilike.%${q}%,street.ilike.%${q}%,city.ilike.%${q}%`);
  const { data } = await query;
  const sites = (data ?? []) as unknown as SiteRow[];
  if (q) {
    // i podle jména klienta
    const { data: byClient } = await supabase.from("clients").select("name, sites(id, name, street, city, zip)").ilike("name", `%${q}%`).limit(10);
    for (const c of byClient ?? [])
      for (const s of (c.sites ?? []) as Omit<SiteRow, "clients">[])
        if (!sites.some((x) => x.id === s.id)) sites.push({ ...s, clients: { name: c.name } });
  }
  const pre = preselected ? (await supabase.from("sites").select("id, name, street, city, zip, clients(name)").eq("id", preselected).maybeSingle()).data as unknown as SiteRow | null : null;

  return (
    <>
      <PageHeader title={tpl.meta.name} subtitle="Pro kterého zákazníka a objekt?" />
      {error && <Alert tone="danger" className="mb-4">{error}</Alert>}

      {pre && (
        <Card className="mb-6 border-2 border-accent-600">
          <p className="mb-1 text-sm text-muted-foreground">Klient uložen. Můžete začít.</p>
          <form action={startProtocolAction}>
            <input type="hidden" name="template" value={tpl.meta.slug} />
            <input type="hidden" name="site_id" value={pre.id} />
            <button className="flex w-full items-center gap-3 rounded-xl bg-accent-600 px-5 py-4 text-left text-lg font-bold text-white hover:bg-accent-700">
              <Play className="size-6" /> Začít kontrolu: {pre.clients?.name} – {pre.name}
            </button>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle className="mb-3">Stávající klient</CardTitle>
          <form className="relative mb-3" role="search">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={q} placeholder="Hledat klienta nebo adresu…" className="pl-12" aria-label="Hledat" />
          </form>
          {!q && sites.length > 0 && <p className="mb-2 text-sm text-muted-foreground">Naposledy použité:</p>}
          {sites.length === 0 ? (
            <p className="text-muted-foreground">{q ? "Nic jsme nenašli. Založte nového klienta vpravo." : "Zatím nemáte žádné klienty."}</p>
          ) : (
            <ul className="space-y-2">
              {sites.map((s) => (
                <li key={s.id}>
                  <form action={startProtocolAction}>
                    <input type="hidden" name="template" value={tpl.meta.slug} />
                    <input type="hidden" name="site_id" value={s.id} />
                    <button className="flex min-h-16 w-full items-center gap-3 rounded-xl border-2 px-4 py-2 text-left hover:border-primary-600">
                      <Building2 className="size-5 shrink-0 text-primary-600" />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{s.clients?.name}</span>
                        <span className="block truncate text-sm text-muted-foreground">{s.name}{address(s) ? ` · ${address(s)}` : ""}</span>
                      </span>
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-sm text-muted-foreground">
            Klient má víc objektů? Přidejte objekt v <Link href="/app/klienti" className="underline">detailu klienta</Link>.
          </p>
        </Card>
        <Card>
          <CardTitle className="mb-3">Nový klient</CardTitle>
          <ClientForm next="protocol" template={tpl.meta.slug} />
        </Card>
      </div>
    </>
  );
}
