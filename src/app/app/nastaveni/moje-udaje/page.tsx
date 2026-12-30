import type { Metadata } from "next";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardTitle } from "@/components/ui/card";
import { ProfileForm, MySignature } from "@/components/settings/profile-form";
import { availableTemplates } from "@/templates";

export const metadata: Metadata = { title: "Moje údaje a podpis" };

export default async function MojeUdajePage() {
  const { supabase, profile, org, user } = await getAppContext();
  let signatureUrl: string | null = null;
  if (profile.signature_path) {
    const { data } = await supabase.storage.from("files").createSignedUrl(profile.signature_path, 3600);
    signatureUrl = data?.signedUrl ?? null;
  }
  return (
    <>
      <PageHeader title="Moje údaje a podpis" subtitle={user.email ?? undefined} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle className="mb-4">Údaje do protokolů</CardTitle>
          <ProfileForm
            initial={{
              full_name: profile.full_name ?? "",
              phone: profile.phone ?? "",
              certificate_number: profile.certificate_number ?? "",
            }}
            certs={availableTemplates()
              .filter((t) => org.templates?.length ? org.templates.includes(t.meta.slug) : true)
              .map((t) => ({ slug: t.meta.slug, name: t.meta.name, label: t.certificateLabel, value: profile.certificates?.[t.meta.slug] ?? "" }))}
          />
        </Card>
        <Card>
          <CardTitle className="mb-1">Můj podpis</CardTitle>
          <p className="mb-4 text-sm text-muted-foreground">Uložený podpis pak u protokolu stačí jedním klepnutím potvrdit.</p>
          <MySignature orgId={org.id} url={signatureUrl} />
        </Card>
      </div>
    </>
  );
}
