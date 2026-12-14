import Link from "next/link";
import type { Metadata } from "next";
import { BellRing, CalendarDays, FilePen, Plus, Timer } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { Alert, Card, CardTitle, EmptyState } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { PLAN_LABEL } from "@/config/pricing";
import { PLANS, TRIAL } from "@/config/pricing";
import { formatDate } from "@/lib/utils";
import { APP } from "@/config/app";
import { DueList } from "@/components/jobs/due-list";
import { JobCard } from "@/components/jobs/job-card";
import { JOB_SELECT, dueToPlan, type JobRow } from "@/lib/jobs";
import { dayLabel, pragueDate, pragueParts, pragueToUtcIso } from "@/lib/datetime";
import { hasFeature } from "@/lib/features";
import { InstallCard } from "@/components/pwa/install-card";
import { Onboarding } from "@/components/app/onboarding";
import { ProtocolList, PROTOCOL_ROW_SELECT, type ProtocolRow } from "@/components/protocol/protocol-list";

export const metadata: Metadata = { title: "Přehled" };

function dates() {
  const now = new Date();
  return {
    today: pragueDate(0, now),
    in60: pragueDate(60, now),
    monthStart: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
  };
}

export default async function PrehledPage({ searchParams }: PageProps<"/app">) {
  const sp = await searchParams;
  const { supabase, profile, org, access, role } = await getAppContext();
  const { today, in60, monthStart } = dates();
  const [{ data: drafts }, due, { count: monthCount }] = await Promise.all([
    supabase.from("protocols").select(PROTOCOL_ROW_SELECT).eq("status", "draft").order("updated_at", { ascending: false }).limit(5),
    // Kontroly k naplánování: poslední protokol u objektu a oboru, termín do 60 dnů nebo propadlý
    dueToPlan(supabase, in60, 8),
    supabase.from("protocols").select("id", { count: "exact", head: true }).neq("status", "draft").gte("signed_at", monthStart),
  ]);
  const draftRows = (drafts ?? []) as unknown as ProtocolRow[];
  const { data: jobsData } = await supabase
    .from("jobs")
    .select(JOB_SELECT)
    .eq("status", "planned")
    .gte("scheduled_at", pragueToUtcIso(today, "00:00"))
    .lt("scheduled_at", pragueToUtcIso(pragueDate(2), "00:00"))
    .order("scheduled_at");
  const soonJobs = (jobsData ?? []) as unknown as JobRow[];
  const canPlan = hasFeature(org, access.canCreate, "planner");
  const showOnboarding = role === "owner" && !org.onboarding_completed_at;
  const [{ count: demoCount }, { count: realCount }] = showOnboarding
    ? await Promise.all([
        supabase.from("protocols").select("id", { count: "exact", head: true }).eq("is_demo", true),
        supabase.from("protocols").select("id", { count: "exact", head: true }).eq("is_demo", false),
      ])
    : [{ count: 0 }, { count: 0 }];
  const firstName = profile.full_name?.split(" ")[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-primary-900 sm:text-3xl">
          {firstName ? `Dobrý den, ${firstName}` : "Dobrý den"}
        </h1>
        <p className="mt-1 text-muted-foreground">{org.name}</p>
      </div>

      {sp.ukazka === "smazana" && <Alert tone="ok">Ukázková data jsme smazali.</Alert>}
      {sp.chyba === "ukazka" && <Alert tone="danger">Ukázku se nepodařilo připravit. Zkuste to prosím znovu.</Alert>}
      {sp.vitejte === "tym" && <Alert tone="ok">Vítejte v týmu {org.name}. Můžete rovnou vytvářet protokoly.</Alert>}

      {showOnboarding && (
        <Onboarding company={!!(org.ico || org.street)} signature={!!profile.signature_path} demo={(demoCount ?? 0) > 0} realProtocol={(realCount ?? 0) > 0} />
      )}

      <InstallCard />

      {(org.plan === "profi" || org.plan === "team") && (monthCount ?? 0) > (PLANS[org.plan].fairUse ?? Infinity) && (
        <Card className="border-warn-600 bg-warn-100 text-sm text-warn-700">
          Tento měsíc máte {monthCount} protokolů – nad rámec férového využití ({PLANS[org.plan].fairUse}). Zatím vás jen upozorňujeme, nic se neúčtuje.
        </Card>
      )}

      {access.canCreate ? (
        <Link href="/app/novy" className={buttonVariants({ size: "lg", className: "h-16 w-full text-lg sm:w-auto" })}>
          <Plus className="size-6!" /> Nový protokol
        </Link>
      ) : (
        <Link href="/app/nastaveni/predplatne" className={buttonVariants({ size: "lg", className: "w-full sm:w-auto" })}>
          Vybrat tarif a pokračovat
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle className="mb-4 flex items-center gap-2">
            <FilePen className="size-5 text-primary-600" /> Rozpracované protokoly
          </CardTitle>
          {draftRows.length ? (
            <ProtocolList rows={draftRows} />
          ) : (
            <EmptyState icon={<FilePen />} title="Nic rozpracovaného" text="Rozpracované protokoly najdete tady a můžete v nich pokračovat." />
          )}
        </Card>
        <Card>
          <CardTitle className="mb-4 flex items-center gap-2">
            <BellRing className="size-5 text-primary-600" /> Blížící se termíny
          </CardTitle>
          {due.length ? (
            <DueList rows={due} canPlan={canPlan} />
          ) : (
            <EmptyState
              icon={<BellRing />}
              title="Zatím žádné termíny"
              text="Tady uvidíte kontroly, které klientům propadnou do 60 dnů."
            />
          )}
        </Card>
        <Card>
          <CardTitle className="mb-4 flex items-center gap-2">
            <CalendarDays className="size-5 text-primary-600" /> Dnes a zítra
          </CardTitle>
          {soonJobs.length ? (
            <div className="space-y-3">
              {soonJobs.map((j) => (
                <div key={j.id}>
                  <p className="mb-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">{dayLabel(pragueParts(j.scheduled_at).date)}</p>
                  <JobCard job={j} canStart={access.canCreate} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={<CalendarDays />} title="Žádné zakázky" text="Naplánované zakázky na dnešek a zítřek uvidíte tady." />
          )}
          <Link href="/app/zakazky" className="mt-3 inline-block text-sm font-semibold text-primary-700 hover:underline">Všechny zakázky →</Link>
        </Card>
        <Card className="space-y-4">
          <CardTitle className="flex items-center gap-2">
            <Timer className="size-5 text-primary-600" /> Tento měsíc
          </CardTitle>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-muted p-4">
              <p className="text-3xl font-extrabold text-primary-900">{monthCount ?? 0}</p>
              <p className="text-sm text-muted-foreground">protokolů</p>
            </div>
            <div className="rounded-xl bg-muted p-4">
              <p className="text-3xl font-extrabold text-primary-900">{Math.round(((monthCount ?? 0) * APP.minutesSavedPerProtocol) / 60)} h</p>
              <p className="text-sm text-muted-foreground">ušetřeno (odhad)</p>
            </div>
          </div>
          <div className="rounded-xl border p-4 text-sm">
            <p className="font-semibold text-primary-900">Tarif: {PLAN_LABEL[org.plan]}</p>
            {org.plan === "trial" && (
              <p className="text-muted-foreground">
                Do {formatDate(org.trial_ends_at)} nebo do {TRIAL.protocolLimit} protokolů (co nastane dřív).
              </p>
            )}
            <Link href="/app/nastaveni/predplatne" className="mt-1 inline-block font-semibold text-primary-600 underline">
              Spravovat předplatné
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
