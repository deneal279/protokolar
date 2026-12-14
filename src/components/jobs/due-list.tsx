import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import type { DueRow } from "@/lib/jobs";
import { TEMPLATES, type TemplateSlug } from "@/templates/registry";
import { formatDate } from "@/lib/utils";
import { pragueDate } from "@/lib/datetime";
import { cn } from "@/lib/utils";

/** Kontroly, které je potřeba naplánovat (propadlé zvýrazněné). */
export function DueList({ rows, canPlan }: { rows: DueRow[]; canPlan: boolean }) {
  const today = pragueDate();
  return (
    <ul className="divide-y">
      {rows.map((r) => {
        const overdue = r.next_due_date < today;
        return (
          <li key={r.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-primary-900">{r.clients?.name ?? "—"}</p>
              <p className="truncate text-sm text-muted-foreground">
                {r.sites?.name}{r.sites?.city ? `, ${r.sites.city}` : ""} · {TEMPLATES[r.template as TemplateSlug]?.name}
              </p>
            </div>
            <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold", overdue ? "bg-danger-50 text-danger-700" : "bg-warn-100 text-warn-700")}>
              {overdue ? "propadlo " : ""}{formatDate(r.next_due_date)}
            </span>
            {canPlan ? (
              <Link
                href={`/app/zakazky/nova?objekt=${r.site_id}&obor=${r.template}`}
                className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border-2 border-primary-800 px-3 text-sm font-bold text-primary-800 hover:bg-primary-50"
                aria-label={`Naplánovat: ${r.clients?.name ?? ""}`}
              >
                <CalendarPlus className="size-4" aria-hidden /> <span className="hidden sm:inline">Naplánovat</span>
              </Link>
            ) : (
              <Link href={`/app/protokoly/${r.id}`} className="shrink-0 text-sm font-semibold text-primary-700 underline">Protokol</Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
