import Link from "next/link";
import type { Metadata } from "next";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { REMINDERS } from "@/config/reminders";
import { hasFeature } from "@/lib/features";
import { saveReminderSettingsAction } from "@/lib/actions/reminders";
import { formatDate } from "@/lib/utils";
import { templateList, TEMPLATES, type TemplateSlug } from "@/templates/registry";
import { getTemplate } from "@/templates";

export const metadata: Metadata = { title: "Připomínky" };

type Pending = { id: string; due_date: string; remind_at: string; recipient: string; template: string; clients: { name: string; email: string | null; reminders_opt_out: boolean } | null; sites: { name: string } | null };

export default async function PripominkyPage({ searchParams }: PageProps<"/app/nastaveni/pripominky">) {
  const sp = await searchParams;
  const { supabase, org, role, access } = await getAppContext();
  const settings = org.email_settings ?? {};
  const allowed = hasFeature(org, access.canCreate, "clientReminders");
  const isOwner = role === "owner";
  const { data } = await supabase
    .from("reminders")
    .select("id, due_date, remind_at, recipient, template, clients(name, email, reminders_opt_out), sites(name)")
    .eq("status", "pending")
    .order("remind_at")
    .limit(30);
  const pending = (data ?? []) as unknown as Pending[];

  return (
    <>
      <PageHeader title="Připomínky" subtitle="Upozornění na další kontrolu – pro vás i pro zákazníky" />
      {sp.ulozeno && <Alert tone="ok" className="mb-4">Uloženo.</Alert>}
      {sp.chyba === "role" && <Alert tone="danger" className="mb-4">Nastavení může měnit jen majitel účtu.</Alert>}
      {!allowed && (
        <Alert tone="warn" className="mb-4">
          Automatické připomínky zákazníkům jsou v tarifu Profi a Tým.{" "}
          <Link href="/app/nastaveni/predplatne" className="font-bold underline">Změnit tarif</Link>. Vám chodí upozornění v každém tarifu.
        </Alert>
      )}

      <Card className="mb-6">
        <CardTitle>Jak to funguje</CardTitle>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>Po podpisu protokolu s termínem další kontroly se připomínky naplánují samy.</li>
          <li>Každé ráno vám přijde souhrn blížících se kontrol a seznam zákazníků, kterým odešla připomínka.</li>
          <li>Zákazník dostane e-mail od vaší firmy, odpověď přijde přímo vám. V e-mailu je odkaz na odhlášení.</li>
          <li>Jakmile u objektu podepíšete novou kontrolu, staré připomínky se zruší.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          Kolik dní předem:{" "}
          {templateList()
            .map((t) => getTemplate(t.slug))
            .filter((t) => t?.nextDue.months)
            .map((t) => `${t!.meta.name} – zákazník ${t!.nextDue.remindClientDaysBefore} dní, vy ${t!.nextDue.remindTechnicianDaysBefore} dní`)
            .join(" · ")}
        </p>
      </Card>

      <Card className="mb-6">
        <form action={saveReminderSettingsAction} className="space-y-4">
          <label className="flex items-center gap-3 font-semibold">
            <input type="checkbox" name="client" defaultChecked={settings["reminders.client"] !== "off"} disabled={!isOwner} className="size-5 accent-accent-600" />
            Posílat připomínky zákazníkům e-mailem
          </label>
          <div>
            <label htmlFor="body" className="mb-1 block font-semibold">Text e-mailu zákazníkovi</label>
            <Textarea id="body" name="body" rows={9} defaultValue={settings["reminders.body"] ?? ""} placeholder={REMINDERS.clientBody} disabled={!isOwner} />
            <p className="mt-1 text-xs text-muted-foreground">
              Prázdné = výchozí text. Proměnné: {"{obor} {objekt} {termin} {posledni} {cislo} {firma} {telefon_text}"}
            </p>
          </div>
          {isOwner && <Button>Uložit</Button>}
        </form>
      </Card>

      <Card>
        <CardTitle>Naplánované připomínky</CardTitle>
        {pending.length ? (
          <ul className="mt-3 divide-y text-sm">
            {pending.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  <b>{r.clients?.name ?? "—"}</b> · {r.sites?.name} · {TEMPLATES[r.template as TemplateSlug]?.name}
                  <span className="block text-muted-foreground">
                    {r.recipient === "client"
                      ? r.clients?.reminders_opt_out
                        ? "Zákazník – odhlášeno"
                        : r.clients?.email
                          ? `Zákazník (${r.clients.email})`
                          : "Zákazník – chybí e-mail, nepošle se"
                      : "Vám (souhrn)"}
                  </span>
                </span>
                <span className="text-right">
                  odešle se {formatDate(r.remind_at)}
                  <span className="block text-muted-foreground">termín {formatDate(r.due_date)}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Zatím nic. Připomínky vzniknou po podpisu protokolu s termínem další kontroly.</p>
        )}
      </Card>
    </>
  );
}
