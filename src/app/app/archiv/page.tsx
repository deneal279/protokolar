import type { Metadata } from "next";
import { Archive } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/card";

export const metadata: Metadata = { title: "Archiv" };

export default function ArchivPage() {
  return (
    <>
      <PageHeader title="Archiv" subtitle="Všechny vaše protokoly" />
      <EmptyState icon={<Archive />} title="Archiv je prázdný" text="Hotové protokoly se tu objeví automaticky." />
    </>
  );
}
