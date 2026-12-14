import Link from "next/link";
import type { Metadata } from "next";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card } from "@/components/ui/card";
import { JobForm } from "@/components/jobs/job-form";
import { hasFeature } from "@/lib/features";
import { jobFormOptions } from "@/lib/jobs-form-data";
import { pragueDate } from "@/lib/datetime";

export const metadata: Metadata = { title: "Naplánovat zakázku" };

export default async function NovaZakazkaPage({ searchParams }: PageProps<"/app/zakazky/nova">) {
  const sp = await searchParams;
  const { supabase, org, user, access } = await getAppContext();
  if (!hasFeature(org, access.canCreate, "planner"))
    return (
      <Alert tone="warn">
        Plánování zakázek je v tarifu Profi a Tým. <Link href="/app/nastaveni/predplatne" className="font-bold underline">Změnit tarif</Link>
      </Alert>
    );
  const { sites, members } = await jobFormOptions(supabase, org.id);
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  const date = str(sp.datum)?.match(/^\d{4}-\d{2}-\d{2}$/) ? str(sp.datum)! : pragueDate(1);
  return (
    <>
      <PageHeader title="Naplánovat zakázku" subtitle="Termín návštěvy u zákazníka" />
      {typeof sp.chyba === "string" && <Alert tone="danger" className="mb-4">{sp.chyba}</Alert>}
      {!sites.length ? (
        <Alert>Nejdřív si založte klienta a objekt v sekci <Link href="/app/klienti" className="font-bold underline">Klienti</Link>.</Alert>
      ) : (
        <Card className="max-w-2xl">
          <JobForm sites={sites} members={members} values={{ site_id: str(sp.objekt), template: str(sp.obor), date, time: "08:00", duration: 60, assigned_to: user.id }} />
        </Card>
      )}
    </>
  );
}
