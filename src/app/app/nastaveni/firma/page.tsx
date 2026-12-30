import type { Metadata } from "next";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card, CardTitle } from "@/components/ui/card";
import { CompanyForm, LogoUpload } from "@/components/settings/company-form";

export const metadata: Metadata = { title: "Firma" };

export default async function FirmaPage() {
  const { supabase, org, role } = await getAppContext();
  const isOwner = role === "owner";
  let logoUrl: string | null = null;
  if (org.logo_path) {
    const { data } = await supabase.storage.from("files").createSignedUrl(org.logo_path, 3600);
    logoUrl = data?.signedUrl ?? null;
  }
  const s = (v: string | null) => v ?? "";
  return (
    <>
      <PageHeader title="Firma" subtitle="Údaje, které se tisknou na protokoly" />
      {!isOwner && <Alert className="mb-4">Údaje firmy může měnit jen majitel.</Alert>}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CompanyForm
            disabled={!isOwner}
            initial={{ name: org.name, ico: s(org.ico), dic: s(org.dic), street: s(org.street), city: s(org.city), zip: s(org.zip), phone: s(org.phone), email: s(org.email), web: s(org.web) }}
          />
        </Card>
        <Card className="self-start">
          <CardTitle className="mb-3">Logo</CardTitle>
          <LogoUpload orgId={org.id} url={logoUrl} disabled={!isOwner} />
        </Card>
      </div>
    </>
  );
}
