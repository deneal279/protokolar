import { APP } from "@/config/app";
import type { Metadata } from "next";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { saveEmailTextsAction } from "@/lib/actions/org";
import { availableTemplates } from "@/templates";

export const metadata: Metadata = { title: "E-maily" };

export default async function EmailyPage({ searchParams }: PageProps<"/app/nastaveni/emaily">) {
  const sp = await searchParams;
  const { org, role } = await getAppContext();
  const isOwner = role === "owner";
  const settings = org.email_settings ?? {};
  return (
    <>
      <PageHeader title="E-maily" subtitle="Text e-mailu, se kterým odchází protokol zákazníkovi" />
      {sp.ulozeno && <Alert tone="ok" className="mb-4">Uloženo.</Alert>}
      {sp.chyba === "role" && <Alert tone="danger" className="mb-4">Texty může měnit jen majitel.</Alert>}
      <Alert className="mb-4">
        E-mail odchází jako „{org.name} přes {APP.name}“, odpovědi zákazníků chodí technikovi. Před odesláním jde text vždy ještě upravit.
        Proměnné: <code>{"{datum} {cislo} {objekt} {firma} {technik} {pristi_kontrola}"}</code>. Prázdné pole = výchozí text.
      </Alert>
      <form action={saveEmailTextsAction} className="space-y-4">
        {availableTemplates().map((t) => (
          <Card key={t.meta.slug}>
            <details>
              <summary className="cursor-pointer text-lg font-extrabold text-primary-900">{t.meta.name}</summary>
              <div className="mt-4 space-y-3">
                <div>
                  <label htmlFor={`${t.meta.slug}.subject`} className="mb-1 block text-sm font-semibold">Předmět</label>
                  <Input id={`${t.meta.slug}.subject`} name={`${t.meta.slug}.subject`} defaultValue={settings[`${t.meta.slug}.subject`] ?? ""} placeholder={t.email.subject} disabled={!isOwner} />
                </div>
                <div>
                  <label htmlFor={`${t.meta.slug}.body`} className="mb-1 block text-sm font-semibold">Text</label>
                  <Textarea id={`${t.meta.slug}.body`} name={`${t.meta.slug}.body`} rows={8} defaultValue={settings[`${t.meta.slug}.body`] ?? ""} placeholder={t.email.body} disabled={!isOwner} />
                </div>
              </div>
            </details>
          </Card>
        ))}
        {isOwner && <Button size="lg">Uložit texty</Button>}
      </form>
    </>
  );
}
