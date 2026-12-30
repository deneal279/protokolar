import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Pencil } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/app/badges";
import { TemplateIcon } from "@/components/template-icon";
import { address } from "@/lib/format";
import { formatDate } from "@/lib/utils";
import { getTemplate, TEMPLATES, templateList, type TemplateSlug } from "@/templates";
import { equipmentTitle } from "@/lib/protocol/summary";
import { startProtocolAction } from "@/lib/actions/protocols";

export default async function ObjektPage({ params }: PageProps<"/app/objekty/[id]">) {
  const { id } = await params;
  const { supabase, access } = await getAppContext();
  const { data: site } = await supabase
    .from("sites")
    .select("*, clients(id, name)")
    .eq("id", id)
    .maybeSingle();
  if (!site) notFound();
  const [{ data: equipment }, { data: protocols }] = await Promise.all([
    supabase.from("equipment").select("id, template, location, inventory_no, data, active").eq("site_id", id).eq("active", true).order("position"),
    supabase
      .from("protocols")
      .select("id, number, template, status, inspection_date, next_due_date")
      .eq("site_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  const client = site.clients as unknown as { id: string; name: string };
  const byTemplate = new Map<string, NonNullable<typeof equipment>>();
  for (const e of equipment ?? []) byTemplate.set(e.template, [...(byTemplate.get(e.template) ?? []), e]);

  return (
    <>
      <PageHeader
        title={site.name}
        subtitle={client?.name}
        action={
          <Link href={`/app/objekty/${id}/upravit`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Pencil /> Upravit
          </Link>
        }
      />
      {address(site) && (
        <p className="-mt-3 mb-6 flex items-center gap-2 text-muted-foreground">
          <MapPin className="size-4" /> {address(site)} ·{" "}
          <Link href={`/app/klienti/${client?.id}`} className="underline">detail klienta</Link>
        </p>
      )}

      {access.canCreate && (
        <Card className="mb-6">
          <CardTitle className="mb-3">Nový protokol pro tento objekt</CardTitle>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {templateList().map((t) => (
              <form key={t.slug} action={startProtocolAction}>
                <input type="hidden" name="template" value={t.slug} />
                <input type="hidden" name="site_id" value={id} />
                <button
                  disabled={!t.available}
                  className="flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-4 text-left font-semibold hover:border-primary-600 disabled:opacity-50"
                >
                  <TemplateIcon name={t.icon} className="size-5 text-primary-600" />
                  {t.name}
                  {!t.available && <span className="ml-auto text-xs font-normal">připravujeme</span>}
                </button>
              </form>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle className="mb-3">Zařízení</CardTitle>
          {byTemplate.size === 0 && (
            <p className="text-muted-foreground">Zařízení se zapíší automaticky při první kontrole a příště se předvyplní.</p>
          )}
          {[...byTemplate.entries()].map(([tplSlug, list]) => {
            const tpl = getTemplate(tplSlug);
            return (
              <div key={tplSlug} className="mb-4">
                <h3 className="mb-2 text-sm font-bold text-muted-foreground uppercase">
                  {TEMPLATES[tplSlug as TemplateSlug]?.name} ({list.length})
                </h3>
                <ul className="divide-y rounded-xl border">
                  {list.map((e, i) => (
                    <li key={e.id} className="px-4 py-2.5">
                      <span className="font-semibold">
                        {e.inventory_no || i + 1}. {tpl ? equipmentTitle(tpl, e.data as Record<string, unknown>) : ""}
                      </span>
                      <span className="block text-sm text-muted-foreground">{e.location}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </Card>
        <Card>
          <CardTitle className="mb-3">Historie protokolů</CardTitle>
          {protocols?.length ? (
            <ul className="divide-y">
              {protocols.map((p) => (
                <li key={p.id}>
                  <Link href={`/app/protokoly/${p.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 hover:underline">
                    <span className="font-semibold">{p.number}</span>
                    <span className="text-muted-foreground">{TEMPLATES[p.template as TemplateSlug]?.name}</span>
                    <span className="text-muted-foreground">{formatDate(p.inspection_date)}</span>
                    <StatusBadge status={p.status} />
                    {p.next_due_date && <span className="w-full text-sm text-muted-foreground">Příští kontrola: {formatDate(p.next_due_date)}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Zatím žádné protokoly.</p>
          )}
        </Card>
      </div>
    </>
  );
}
