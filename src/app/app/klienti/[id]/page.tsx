import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, ChevronRight, Mail, MapPin, Pencil, Phone } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { SiteForm } from "@/components/clients/site-form";
import { StatusBadge } from "@/components/app/badges";
import { address } from "@/lib/format";
import { formatDate } from "@/lib/utils";
import { TEMPLATES, type TemplateSlug } from "@/templates/registry";

export default async function KlientPage({ params }: PageProps<"/app/klienti/[id]">) {
  const { id } = await params;
  const { supabase } = await getAppContext();
  const { data: client } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!client) notFound();
  const [{ data: sites }, { data: protocols }] = await Promise.all([
    supabase.from("sites").select("id, name, street, city, zip").eq("client_id", id).order("name"),
    supabase
      .from("protocols")
      .select("id, number, template, status, inspection_date, site_id")
      .eq("client_id", id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  return (
    <>
      <PageHeader
        title={client.name}
        subtitle={client.ico ? `IČO ${client.ico}${client.dic ? ` · DIČ ${client.dic}` : ""}` : undefined}
        action={
          <Link href={`/app/klienti/${id}/upravit`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Pencil /> Upravit
          </Link>
        }
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.3fr]">
        <Card className="space-y-3">
          <CardTitle>Kontakt</CardTitle>
          {client.contact_person && <p className="font-medium">{client.contact_person}</p>}
          {client.email && (
            <p className="flex items-center gap-2"><Mail className="size-4 text-muted-foreground" /> <a href={`mailto:${client.email}`} className="underline">{client.email}</a></p>
          )}
          {client.phone && (
            <p className="flex items-center gap-2"><Phone className="size-4 text-muted-foreground" /> <a href={`tel:${client.phone}`} className="underline">{client.phone}</a></p>
          )}
          {address(client) && (
            <p className="flex items-center gap-2"><MapPin className="size-4 text-muted-foreground" /> {address(client)}</p>
          )}
          {!client.email && <p className="text-sm text-warn-700">Chybí e-mail – bez něj nepůjde protokol odeslat.</p>}
          {client.note && <p className="text-sm text-muted-foreground">{client.note}</p>}
        </Card>

        <Card>
          <CardTitle className="mb-3">Objekty</CardTitle>
          <ul className="divide-y rounded-xl border">
            {(sites ?? []).map((s) => (
              <li key={s.id}>
                <Link href={`/app/objekty/${s.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-muted">
                  <Building2 className="size-5 text-primary-600" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{s.name}</span>
                    <span className="block text-sm text-muted-foreground">{address(s)}</span>
                  </span>
                  <ChevronRight className="size-5 text-muted-foreground" />
                </Link>
              </li>
            ))}
            {!sites?.length && <li className="px-4 py-3 text-muted-foreground">Zatím žádný objekt.</li>}
          </ul>
          <details className="mt-4">
            <summary className="cursor-pointer font-semibold text-primary-600">+ Přidat objekt</summary>
            <div className="mt-4">
              <SiteForm clientId={id} />
            </div>
          </details>
        </Card>
      </div>

      <Card className="mt-6">
        <CardTitle className="mb-3">Protokoly</CardTitle>
        {protocols?.length ? (
          <ul className="divide-y">
            {protocols.map((p) => (
              <li key={p.id}>
                <Link href={`/app/protokoly/${p.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:underline">
                  <span className="font-semibold">{p.number}</span>
                  <span className="text-muted-foreground">{TEMPLATES[p.template as TemplateSlug]?.name}</span>
                  <span className="text-muted-foreground">{formatDate(p.inspection_date)}</span>
                  <StatusBadge status={p.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">Zatím žádné protokoly.</p>
        )}
      </Card>
    </>
  );
}
