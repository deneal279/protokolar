import Link from "next/link";
import type { Metadata } from "next";
import { BellRing, CalendarDays, FilePen, Plus, Timer } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { Card, CardTitle, EmptyState } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { PLAN_LABEL } from "@/config/pricing";
import { TRIAL } from "@/config/pricing";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Přehled" };

export default async function PrehledPage() {
  const { profile, org, access } = await getAppContext();
  const firstName = profile.full_name?.split(" ")[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-primary-900 sm:text-3xl">
          {firstName ? `Dobrý den, ${firstName}` : "Dobrý den"}
        </h1>
        <p className="mt-1 text-muted-foreground">{org.name}</p>
      </div>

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
          <EmptyState icon={<FilePen />} title="Nic rozpracovaného" text="Rozpracované protokoly najdete tady a můžete v nich pokračovat." />
        </Card>
        <Card>
          <CardTitle className="mb-4 flex items-center gap-2">
            <BellRing className="size-5 text-primary-600" /> Blížící se termíny
          </CardTitle>
          <EmptyState
            icon={<BellRing />}
            title="Zatím žádné termíny"
            text="Po prvním protokolu tu uvidíte kontroly, které klientům brzy propadnou."
          />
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
              <p className="text-3xl font-extrabold text-primary-900">0</p>
              <p className="text-sm text-muted-foreground">protokolů</p>
            </div>
            <div className="rounded-xl bg-muted p-4">
              <p className="text-3xl font-extrabold text-primary-900">0 h</p>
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
