import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { StatusBadge } from "@/components/app/badges";
import { TemplateIcon } from "@/components/template-icon";
import { TEMPLATES, type TemplateSlug } from "@/templates";
import { formatDate } from "@/lib/utils";

export interface ProtocolRow {
  id: string;
  number: string;
  template: string;
  status: "draft" | "signed" | "sent";
  version: number;
  inspection_date: string;
  next_due_date: string | null;
  clients: { name: string } | null;
  sites: { name: string } | null;
}

export const PROTOCOL_ROW_SELECT =
  "id, number, template, status, version, inspection_date, next_due_date, clients(name), sites(name)";

export function ProtocolList({ rows, showDue }: { rows: ProtocolRow[]; showDue?: boolean }) {
  return (
    <ul className="divide-y overflow-hidden rounded-2xl border bg-white">
      {rows.map((p) => {
        const meta = TEMPLATES[p.template as TemplateSlug];
        return (
          <li key={p.id}>
            <Link href={`/app/protokoly/${p.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-muted">
              {meta && (
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-700">
                  <TemplateIcon name={meta.icon} className="size-5" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2">
                  <span className="truncate font-semibold">{p.clients?.name ?? "Bez klienta"}</span>
                  <StatusBadge status={p.status} />
                </span>
                <span className="block truncate text-sm text-muted-foreground">
                  {p.number}
                  {p.version > 1 ? ` v${p.version}` : ""} · {p.sites?.name ?? ""} ·{" "}
                  {showDue && p.next_due_date ? `kontrola do ${formatDate(p.next_due_date)}` : formatDate(p.inspection_date)}
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
