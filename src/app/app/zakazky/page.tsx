import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/card";

export const metadata: Metadata = { title: "Zakázky" };

export default function ZakazkyPage() {
  return (
    <>
      <PageHeader title="Zakázky" subtitle="Plánovač kontrol a výjezdů" />
      <EmptyState icon={<CalendarDays />} title="Zatím žádné zakázky" text="Plánovač zakázek s kalendářem přibude ve fázi 6." />
    </>
  );
}
