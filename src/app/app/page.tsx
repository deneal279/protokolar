import Link from "next/link";
import type { Metadata } from "next";
import { BellRing, CalendarDays, FilePen, Plus, Timer } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { Card, CardTitle, EmptyState } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { PLAN_LABEL } from "@/config/pricing";
import { PLANS, TRIAL } from "@/config/pricing";
import { formatDate } from "@/lib/utils";
import { APP } from "@/config/app";
import { InstallCard } from "@/components/pwa/install-card";
import { ProtocolList, PROTOCOL_ROW_SELECT, type ProtocolRow } from "@/components/protocol/protocol-list";

export const metadata: Metadata = { title: "Přehled" };

function dates() {
  const now = new Date();
  return {
    today: now.toISOString().slice(0, 10),
    in60: new Date(now.getTime() + 60 * 864e5).toISOString().slice(0, 10),
    monthStart: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
  };
}

export default async function PrehledPage() {
  const { supabase, profile, org, access } = await getAppContext();
  const { today, in60, monthStart } = dates();
  const [{ data: drafts }, { data: due }, { count: monthCount }] = await Promise.all([
    supabase.from("protocols").select(PROTOCOL_ROW_SELECT).eq("status", "draft").order("updated_at", { ascending: false }).limit(5),
    // Nejnovější podepsané protokoly, jejichž příští kontrola se blíží (bez nahrazených verzí)
    supabase.from("protocols").select(PROTOCOL_ROW_SELECT).neq("status", "draft").lte("next_due_date", in60).gte("next_due_date", today).order("next_due_date").limit(8),
    supabase.from("protocols").select("id", { count: "exact", head: true }).neq("status", "draft").gte("signed_at", monthStart),
  ]);
  const draftRows = (drafts ?? []) as unknown as ProtocolRow[];
  const dueRows = (due ?? []) as unknown as ProtocolRow[];
  const firstName = profile.full_name?.split(" ")[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-primary-900 sm:text-3xl">
          {firstName ? `Dobrý den, ${firstName}` : "Dobrý den"}
        </h1>
        <p className="mt-1 text-muted-foreground">{org.name}</p>
      </div>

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
          {dueRows.length ? (
            <ProtocolList rows={dueRows} showDue />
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
          <EmptyState icon={<CalendarDays />} title="Žádné zakázky" text="Naplánované zakázky na dnešek a zítřek." />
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
