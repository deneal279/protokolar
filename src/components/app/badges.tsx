import { cn } from "@/lib/utils";

const STATUS = {
  draft: { label: "Rozpracovaný", cls: "bg-warn-100 text-warn-700" },
  signed: { label: "Podepsaný", cls: "bg-primary-100 text-primary-800" },
  sent: { label: "Odeslaný", cls: "bg-ok-50 text-ok-700" },
} as const;

export function StatusBadge({ status }: { status: keyof typeof STATUS }) {
  const s = STATUS[status];
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold", s.cls)}>{s.label}</span>;
}

export function Tone({ tone, children }: { tone: "ok" | "warn" | "danger" | "muted"; children: React.ReactNode }) {
  const cls = {
    ok: "bg-ok-50 text-ok-700",
    warn: "bg-warn-100 text-warn-700",
    danger: "bg-danger-50 text-danger-700",
    muted: "bg-muted text-muted-foreground",
  }[tone];
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold", cls)}>{children}</span>;
}
