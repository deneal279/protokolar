import Link from "next/link";
import type { Metadata } from "next";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Field, Input } from "@/components/ui/input";
import { deleteCompanyAction, deleteMyAccountAction } from "@/lib/actions/account";

export const metadata: Metadata = { title: "Smazat účet" };

const ERR: Record<string, string> = {
  role: "Celou firmu může smazat jen majitel.",
  nazev: "Název firmy nesouhlasí. Opište ho prosím přesně.",
  platby: "Nepodařilo se zrušit předplatné, proto jsme nic nesmazali. Zkuste to prosím za chvíli znovu.",
  mazani: "Smazání se nedokončilo. Zkuste to prosím znovu.",
  majitel: "Jste jediný majitel firmy. Nejdřív předejte roli majitele kolegovi, nebo smažte celou firmu.",
};

export default async function SmazatPage({ searchParams }: PageProps<"/app/nastaveni/smazat">) {
  const { chyba } = await searchParams;
  const { supabase, org, role, user } = await getAppContext();
  const { count: owners } = await supabase
    .from("memberships")
    .select("user_id", { count: "exact", head: true })
    .eq("org_id", org.id)
    .eq("role", "owner")
    .neq("user_id", user.id);
  const canLeave = role !== "owner" || !!owners;
  return (
    <>
      <PageHeader title="Smazat účet" subtitle="Smazání je nevratné" />
      {typeof chyba === "string" && ERR[chyba] && <Alert tone="danger" className="mb-4">{ERR[chyba]}</Alert>}
      <div className="space-y-4">
        {canLeave && (
          <Card>
            <CardTitle className="mb-2">Smazat jen mě</CardTitle>
            <p className="mb-4 text-sm text-muted-foreground">Zmizí vaše přihlášení a osobní údaje. Podepsané protokoly zůstanou firmě {org.name}.</p>
            <form action={deleteMyAccountAction}>
              <ConfirmButton question="Opravdu smazat váš účet? Nejde to vrátit." className={buttonVariants({ variant: "outline", className: "text-danger-700" })}>
                Smazat můj účet
              </ConfirmButton>
            </form>
          </Card>
        )}
        {role === "owner" && (
          <Card>
            <CardTitle className="mb-2">Smazat celou firmu</CardTitle>
            <ul className="mb-4 list-disc space-y-1 pl-5 text-sm">
              <li>Smažou se všechny protokoly, PDF, fotky, klienti, zakázky i účty kolegů.</li>
              <li>Předplatné se hned zruší a zaplacené období se nevrací.</li>
              <li>Protokoly z kontrol můžete být povinni uchovat. <Link href="/app/nastaveni/export" className="font-semibold underline">Nejdřív si stáhněte export dat.</Link></li>
            </ul>
            <form action={deleteCompanyAction} className="space-y-4">
              <Field label={`Pro potvrzení opište název firmy: ${org.name}`} htmlFor="nazev">
                <Input id="nazev" name="nazev" required autoComplete="off" />
              </Field>
              <Button variant="danger" className="h-auto min-h-12 py-2 whitespace-normal">Nevratně smazat firmu a všechna data</Button>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
