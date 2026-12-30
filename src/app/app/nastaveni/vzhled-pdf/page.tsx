import Link from "next/link";
import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_PDF_COLOR, PDF_COLORS } from "@/config/branding";
import { savePdfSettingsAction } from "@/lib/actions/org";
import { templateList } from "@/templates/registry";

export const metadata: Metadata = { title: "Vzhled PDF" };

export default async function VzhledPdfPage({ searchParams }: PageProps<"/app/nastaveni/vzhled-pdf">) {
  const sp = await searchParams;
  const { org, role } = await getAppContext();
  const isOwner = role === "owner";
  const current = org.pdf_settings?.color ?? DEFAULT_PDF_COLOR;
  return (
    <>
      <PageHeader title="Vzhled PDF" subtitle="Barva, logo a patička protokolů" />
      {sp.ulozeno && <Alert tone="ok" className="mb-4">Uloženo. Projeví se na nově podepsaných protokolech.</Alert>}
      {sp.chyba === "role" && <Alert tone="danger" className="mb-4">Vzhled může měnit jen majitel.</Alert>}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <form action={savePdfSettingsAction} className="space-y-5">
            <fieldset disabled={!isOwner}>
              <legend className="mb-2 font-semibold">Barva protokolu</legend>
              <div className="grid grid-cols-4 gap-3">
                {PDF_COLORS.map((c) => (
                  <label key={c.value} className="flex cursor-pointer flex-col items-center gap-1 text-xs">
                    <input type="radio" name="color" value={c.value} defaultChecked={c.value === current} className="peer sr-only" />
                    <span className="size-12 rounded-xl ring-offset-2 peer-checked:ring-4 peer-checked:ring-accent-600 peer-focus-visible:ring-4 peer-focus-visible:ring-primary-500" style={{ background: c.value }} />
                    {c.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="footer" className="mb-1 block font-semibold">Text v patičce (nepovinné)</label>
              <Input id="footer" name="footer" maxLength={160} defaultValue={org.pdf_settings?.footer ?? ""} placeholder="Např. Revize a servis od roku 1998 · www.firma.cz" disabled={!isOwner} />
            </div>
            <p className="text-sm text-muted-foreground">
              Logo a údaje firmy nastavíte v <Link href="/app/nastaveni/firma" className="font-semibold underline">Nastavení → Firma</Link>.
            </p>
            {isOwner && <Button>Uložit</Button>}
          </form>
        </Card>
        <Card>
          <CardTitle className="mb-2">Náhled</CardTitle>
          <p className="mb-4 text-sm text-muted-foreground">Ukázkový protokol s vaším logem, barvou a údaji (po uložení).</p>
          <div className="flex flex-wrap gap-2">
            {templateList().map((t) => (
              <a key={t.slug} href={`/api/nastaveni/ukazka-pdf?obor=${t.slug}`} target="_blank" rel="noopener" className={buttonVariants({ variant: "outline", size: "sm" })}>
                <FileText /> {t.name}
              </a>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
