import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { isOperator } from "@/lib/operator";
import { runHealthChecks, type Check } from "@/lib/health";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Stav služeb" };

const ICON = { ok: CircleCheck, warn: CircleAlert, fail: CircleX };
const TONE = { ok: "text-ok-600", warn: "text-warn-700", fail: "text-danger-600" };

/** Jen pro provozovatele (ADMIN_EMAILS): co je zapojené a co ještě chybí. */
export default async function StavPage() {
  const { user } = await getAppContext();
  if (!isOperator(user.email)) notFound();
  const groups = await runHealthChecks();
  const all = groups.flatMap((g) => g.checks);
  const bad = all.filter((c) => c.status === "fail").length;
  return (
    <>
      <PageHeader title="Stav služeb" subtitle={bad ? `Chybí ještě ${bad} ${bad === 1 ? "věc" : bad < 5 ? "věci" : "věcí"}` : "Vše potřebné je zapojené"} />
      <div className="space-y-4">
        {groups.map((g) => (
          <Card key={g.title}>
            <h2 className="mb-2 text-lg font-extrabold text-primary-900">{g.title}</h2>
            <ul className="divide-y divide-border">
              {g.checks.map((c: Check) => {
                const Icon = ICON[c.status];
                return (
                  <li key={c.label} className="flex gap-3 py-3">
                    <Icon className={cn("mt-0.5 size-5 shrink-0", TONE[c.status])} aria-label={c.status === "ok" ? "V pořádku" : c.status === "warn" ? "Upozornění" : "Chybí"} />
                    <div className="min-w-0">
                      <p className="font-semibold">{c.label}</p>
                      <p className="break-words text-sm text-muted-foreground">{c.detail}</p>
                      {c.fix && c.status !== "ok" && <p className="mt-1 text-sm"><b>Co udělat:</b> {c.fix}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
        <p className="text-sm text-muted-foreground">Stránku vidíte jen vy (e-mail v proměnné ADMIN_EMAILS). Po změně proměnných ve Vercelu dejte Redeploy a stránku obnovte.</p>
      </div>
    </>
  );
}
