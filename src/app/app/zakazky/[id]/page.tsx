import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { JobForm } from "@/components/jobs/job-form";
import { JobCard } from "@/components/jobs/job-card";
import { hasFeature } from "@/lib/features";
import { jobFormOptions } from "@/lib/jobs-form-data";
import { JOB_SELECT, type JobRow } from "@/lib/jobs";
import { pragueParts } from "@/lib/datetime";
import { cancelJobAction, restoreJobAction } from "@/lib/actions/jobs";
import Link from "next/link";

export const metadata: Metadata = { title: "Zakázka" };

export default async function ZakazkaPage({ params, searchParams }: PageProps<"/app/zakazky/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, org, access } = await getAppContext();
  const { data } = await supabase.from("jobs").select(JOB_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound();
  const job = data as unknown as JobRow;
  const canPlan = hasFeature(org, access.canCreate, "planner");
  const { data: protocol } = await supabase.from("protocols").select("id, status, number").eq("job_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { date, time } = pragueParts(job.scheduled_at);

  return (
    <>
      <PageHeader title="Zakázka" subtitle={`${job.clients?.name ?? ""} · ${job.sites?.name ?? ""}`} />
      {typeof sp.chyba === "string" && <Alert tone="danger" className="mb-4">{sp.chyba}</Alert>}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4">
          <JobCard job={job} canStart={access.canCreate} />
          {protocol && (
            <Alert tone={protocol.status === "draft" ? "warn" : "ok"}>
              {protocol.status === "draft" ? "Rozpracovaný protokol: " : "Protokol: "}
              <Link href={`/app/protokoly/${protocol.id}`} className="font-bold underline">{protocol.number ?? "otevřít"}</Link>
            </Alert>
          )}
          {job.status === "planned" ? (
            <form action={cancelJobAction}>
              <input type="hidden" name="id" value={job.id} />
              <Button variant="ghost" className="text-danger-700">Zrušit zakázku</Button>
            </form>
          ) : (
            <form action={restoreJobAction}>
              <input type="hidden" name="id" value={job.id} />
              <Button variant="outline">Vrátit mezi naplánované</Button>
            </form>
          )}
        </div>
        {canPlan && job.status === "planned" && (
          <Card>
            <h2 className="mb-4 text-lg font-extrabold text-primary-900">Upravit termín</h2>
            <EditForm supabase={supabase} orgId={org.id} job={job} date={date} time={time} />
          </Card>
        )}
      </div>
    </>
  );
}

async function EditForm({ supabase, orgId, job, date, time }: { supabase: Awaited<ReturnType<typeof getAppContext>>["supabase"]; orgId: string; job: JobRow; date: string; time: string }) {
  const { sites, members } = await jobFormOptions(supabase, orgId);
  return (
    <JobForm
      sites={sites}
      members={members}
      values={{ id: job.id, site_id: job.site_id ?? undefined, template: job.template, date, time, duration: job.duration_minutes ?? 60, assigned_to: job.assigned_to, note: job.note, notified: !!job.client_notified_at }}
    />
  );
}
