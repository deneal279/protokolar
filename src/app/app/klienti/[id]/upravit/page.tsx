import { notFound } from "next/navigation";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { ClientForm } from "@/components/clients/client-form";

export default async function UpravitKlientaPage({ params }: PageProps<"/app/klienti/[id]/upravit">) {
  const { id } = await params;
  const { supabase } = await getAppContext();
  const { data: client } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!client) notFound();
  return (
    <>
      <PageHeader title="Upravit klienta" subtitle={client.name} />
      <Card className="max-w-2xl">
        <ClientForm initial={client} />
      </Card>
    </>
  );
}
