import type { Metadata } from "next";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card } from "@/components/ui/card";
import { PLAN_LABEL, TRIAL } from "@/config/pricing";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Předplatné" };

export default async function PredplatnePage() {
  const { org, access } = await getAppContext();
  return (
    <>
      <PageHeader title="Předplatné" />
      <Card className="max-w-xl space-y-3">
        <p className="text-lg font-bold text-primary-900">Aktuální tarif: {PLAN_LABEL[org.plan]}</p>
        {org.plan === "trial" && (
          <p>
            Zkušební doba do <strong>{formatDate(org.trial_ends_at)}</strong>
            {access.trialDaysLeft ? ` (zbývá ${access.trialDaysLeft} dní)` : ""}, nejvýše {TRIAL.protocolLimit} protokolů.
          </p>
        )}
        <Alert>Výběr tarifu a platby kartou přibudou ve fázi 4.</Alert>
      </Card>
    </>
  );
}
