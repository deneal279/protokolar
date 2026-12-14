import { notFound } from "next/navigation";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Card } from "@/components/ui/card";
import { SiteForm } from "@/components/clients/site-form";

export default async function UpravitObjektPage({ params }: PageProps<"/app/objekty/[id]/upravit">) {
  const { id } = await params;
  const { supabase } = await getAppContext();
  const { data: site } = await supabase.from("sites").select("*").eq("id", id).maybeSingle();
  if (!site) notFound();
  return (
    <>
      <PageHeader title="Upravit objekt" />
      <Card className="max-w-2xl">
        <SiteForm clientId={site.client_id} initial={site} />
      </Card>
    </>
  );
}
