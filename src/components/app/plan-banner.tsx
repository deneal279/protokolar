import Link from "next/link";
import type { AccessState } from "@/lib/session";

/** Pruh nahoře: zkušební doba, neuhrazená platba, režim jen čtení. */
export function PlanBanner({ access }: { access: AccessState }) {
  const link = (
    <Link href="/app/nastaveni/predplatne" className="font-bold underline">
      Vybrat tarif
    </Link>
  );
  if (access.reason === "trial" && access.trialDaysLeft !== null && access.trialDaysLeft <= 5)
    return (
      <div className="bg-warn-100 px-4 py-2 text-center text-sm text-warn-700">
        Zkušební doba končí za {access.trialDaysLeft} {access.trialDaysLeft === 1 ? "den" : access.trialDaysLeft < 5 ? "dny" : "dní"}. {link}
      </div>
    );
  if (access.reason === "trial_expired" || access.reason === "read_only")
    return (
      <div className="bg-danger-50 px-4 py-2 text-center text-sm text-danger-700">
        Účet je v režimu jen pro čtení. Archiv a PDF máte k dispozici, nové protokoly ne. {link}
      </div>
    );
  if (access.reason === "credits" && access.credits <= 2)
    return (
      <div className="bg-warn-100 px-4 py-2 text-center text-sm text-warn-700">
        Zbývají {access.credits} zakoupené protokoly.{" "}
        <Link href="/app/nastaveni/predplatne" className="font-bold underline">
          Dokoupit nebo vybrat tarif
        </Link>
      </div>
    );
  if (access.reason === "past_due")
    return (
      <div className="bg-danger-50 px-4 py-2 text-center text-sm text-danger-700">
        Poslední platba se nepovedla. Zkontrolujte prosím platební kartu – jinak účet za pár dní přejde do režimu jen pro čtení.{" "}
        <Link href="/app/nastaveni/predplatne" className="font-bold underline">
          Upravit platbu
        </Link>
      </div>
    );
  return null;
}
