import type { Metadata } from "next";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/card";

export const metadata: Metadata = { title: "Klienti" };

export default function KlientiPage() {
  return (
    <>
      <PageHeader title="Klienti" subtitle="Klienti, objekty a zařízení" />
      <EmptyState icon={<Users />} title="Zatím žádní klienti" text="Evidence klientů a objektů přibude ve fázi 2." />
    </>
  );
}
