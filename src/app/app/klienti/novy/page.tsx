import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { ClientForm } from "@/components/clients/client-form";

export const metadata: Metadata = { title: "Nový klient" };

export default function NovyKlientPage() {
  return (
    <>
      <PageHeader title="Nový klient" />
      <Card className="max-w-2xl">
        <ClientForm />
      </Card>
    </>
  );
}
