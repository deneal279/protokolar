import Link from "next/link";
import { CalendarPlus, Clock, MailCheck, MapPin, Phone, Play } from "lucide-react";
import { TemplateIcon } from "@/components/template-icon";
import { startProtocolAction } from "@/lib/actions/protocols";
import { pragueParts } from "@/lib/datetime";
import { address } from "@/lib/format";
import type { JobRow } from "@/lib/jobs";
import { TEMPLATES, type TemplateSlug } from "@/templates/registry";
import { cn } from "@/lib/utils";

export function JobCard({ job, overdue, canStart }: { job: JobRow; overdue?: boolean; canStart: boolean }) {
  const t = TEMPLATES[job.template as TemplateSlug];
  const { time } = pragueParts(job.scheduled_at);
  const addr = address(job.sites);
  return (
    <div className={cn("rounded-2xl border bg-white p-4", overdue && "border-warn-300 bg-warn-50", job.status !== "planned" && "opacity-60")}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
          {t && <TemplateIcon name={t.icon} className="size-5" aria-hidden />}
        </span>
        <Link href={`/app/zakazky/${job.id}`} className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <Clock className="size-4" aria-hidden /> {time}
            {job.duration_minutes ? ` · ${job.duration_minutes} min` : ""}
            {job.status === "done" && <span className="rounded-full bg-ok-50 px-2 text-xs text-ok-700">hotovo</span>}
            {job.status === "canceled" && <span className="rounded-full bg-muted px-2 text-xs">zrušeno</span>}
            {overdue && <span className="rounded-full bg-warn-100 px-2 text-xs text-warn-700">nedokončeno</span>}
          </p>
          <p className="truncate font-bold text-primary-900">{job.clients?.name ?? "—"}</p>
          <p className="truncate text-sm">{job.sites?.name} · {t?.name}</p>
          {addr && <p className="flex items-center gap-1 truncate text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0" aria-hidden />{addr}</p>}
          {job.note && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{job.note}</p>}
          {job.client_notified_at && <p className="mt-1 flex items-center gap-1 text-xs text-ok-700"><MailCheck className="size-3.5" aria-hidden />Zákazník má termín v e-mailu</p>}
        </Link>
      </div>
      {job.status === "planned" && (
        <div className="mt-3 flex flex-wrap gap-2">
          {canStart && job.site_id && (
            <form action={startProtocolAction}>
              <input type="hidden" name="template" value={job.template} />
              <input type="hidden" name="site_id" value={job.site_id} />
              <input type="hidden" name="job_id" value={job.id} />
              <button className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent-600 px-4 text-sm font-bold text-white hover:bg-accent-700">
                <Play className="size-4" aria-hidden /> Začít protokol
              </button>
            </form>
          )}
          {addr && (
            <a href={`https://maps.google.com/?q=${encodeURIComponent(addr)}`} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 px-3 text-sm font-semibold text-primary-800">
              <MapPin className="size-4" aria-hidden /> Navigovat
            </a>
          )}
          {job.clients?.phone && (
            <a href={`tel:${job.clients.phone}`} className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 px-3 text-sm font-semibold text-primary-800">
              <Phone className="size-4" aria-hidden /> Volat
            </a>
          )}
          <a href={`/api/zakazky/${job.id}/ics`} className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 px-3 text-sm font-semibold text-primary-800">
            <CalendarPlus className="size-4" aria-hidden /> Do kalendáře
          </a>
        </div>
      )}
    </div>
  );
}
