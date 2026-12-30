import Link from "next/link";
import type { Metadata } from "next";
import { CalendarDays, CalendarPlus, History } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card, CardTitle, EmptyState } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { JobCard } from "@/components/jobs/job-card";
import { DueList } from "@/components/jobs/due-list";
import { hasFeature } from "@/lib/features";
import { JOB_SELECT, dueToPlan, type JobRow } from "@/lib/jobs";
import { dayLabel, pragueDate, pragueParts, pragueToUtcIso } from "@/lib/datetime";

export const metadata: Metadata = { title: "Zakázky" };

const EMAIL: Record<string, { tone: "ok" | "warn" | "danger"; text: string }> = {
  ok: { tone: "ok", text: "Zákazníkovi odešel e-mail s termínem a pozvánkou do kalendáře." },
  chybi: { tone: "warn", text: "Zákazník nemá vyplněný e-mail, termín jsme mu neposlali." },
  vypnuto: { tone: "warn", text: "Odesílání e-mailů zatím není zapnuté (chybí klíč Resend)." },
  chyba: { tone: "danger", text: "Zakázka je uložená, ale e-mail zákazníkovi se nepodařilo odeslat." },
};

export default async function ZakazkyPage({ searchParams }: PageProps<"/app/zakazky">) {
  const sp = await searchParams;
  const { supabase, org, access } = await getAppContext();
  const canPlan = hasFeature(org, access.canCreate, "planner");
  const history = sp.zobrazit === "historie";
  const todayStart = pragueToUtcIso(pragueDate(), "00:00");

  const jobsQuery = history
    ? supabase.from("jobs").select(JOB_SELECT).neq("status", "planned").order("scheduled_at", { ascending: false }).limit(40)
    : supabase.from("jobs").select(JOB_SELECT).eq("status", "planned").order("scheduled_at").limit(100);
  const [{ data: jobsData }, due] = await Promise.all([jobsQuery, history ? Promise.resolve([]) : dueToPlan(supabase, pragueDate(60))]);
  const jobs = (jobsData ?? []) as unknown as JobRow[];

  const groups = new Map<string, JobRow[]>();
  for (const j of jobs) {
    const d = pragueParts(j.scheduled_at).date;
    groups.set(d, [...(groups.get(d) ?? []), j]);
  }
  const email = typeof sp.email === "string" ? EMAIL[sp.email] : null;

  return (
    <>
      <PageHeader
        title="Zakázky"
        subtitle="Plánovač kontrol a výjezdů"
        action={
          canPlan ? (
            <Link href="/app/zakazky/nova" className={buttonVariants({ size: "sm" })}>
              <CalendarPlus /> Naplánovat
            </Link>
          ) : undefined
        }
      />
      {sp.ulozeno && <Alert tone="ok" className="mb-4">Zakázka je uložená.</Alert>}
      {email && <Alert tone={email.tone} className="mb-4">{email.text}</Alert>}
      {sp.zruseno && <Alert className="mb-4">Zakázka byla zrušena.</Alert>}
      {(!canPlan || sp.chyba === "tarif") && (
        <Alert tone="warn" className="mb-4">
          Plánování zakázek je v tarifu Profi a Tým.{" "}
          <Link href="/app/nastaveni/predplatne" className="font-bold underline">Změnit tarif</Link>. Blížící se termíny vidíte i tak.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section aria-labelledby="planned">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="planned" className="text-lg font-extrabold text-primary-900">{history ? "Hotové a zrušené" : "Naplánované"}</h2>
            <Link href={history ? "/app/zakazky" : "/app/zakazky?zobrazit=historie"} className="flex items-center gap-1 text-sm font-semibold text-primary-700 hover:underline">
              {history ? <><CalendarDays className="size-4" /> Naplánované</> : <><History className="size-4" /> Historie</>}
            </Link>
          </div>
          {jobs.length ? (
            <div className="space-y-5">
              {[...groups].map(([date, list]) => (
                <div key={date}>
                  <h3 className="mb-2 text-sm font-bold tracking-wide text-muted-foreground uppercase first-letter:uppercase">{dayLabel(date)}</h3>
                  <div className="space-y-3">
                    {list.map((j) => (
                      <JobCard key={j.id} job={j} canStart={access.canCreate} overdue={j.status === "planned" && j.scheduled_at < todayStart} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState
                icon={<CalendarDays />}
                title={history ? "Zatím nic" : "Žádné naplánované zakázky"}
                text={history ? "Tady uvidíte hotové a zrušené zakázky." : "Naplánujte návštěvu z blížících se termínů vpravo, nebo tlačítkem Naplánovat."}
              />
            </Card>
          )}
        </section>

        {!history && (
          <section aria-labelledby="due">
            <Card>
              <CardTitle id="due" className="mb-1">K naplánování</CardTitle>
              <p className="mb-2 text-sm text-muted-foreground">Kontroly s termínem do 60 dnů nebo už propadlé.</p>
              {due.length ? (
                <DueList rows={due} canPlan={canPlan} />
              ) : (
                <p className="py-4 text-sm text-muted-foreground">Vše je naplánované. Termíny se tu objeví z podepsaných protokolů.</p>
              )}
            </Card>
          </section>
        )}
      </div>
    </>
  );
}
