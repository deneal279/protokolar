import type { Metadata } from "next";
import { Download } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { Alert, Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { EXPORT_LIMITS } from "@/lib/export";

export const metadata: Metadata = { title: "Export dat" };

export default async function ExportPage() {
  const { supabase, role } = await getAppContext();
  const { data } = await supabase.from("protocols").select("inspection_date").eq("is_demo", false).not("pdf_path", "is", null).order("inspection_date").limit(1);
  const first = data?.[0]?.inspection_date ? Number(String(data[0].inspection_date).slice(0, 4)) : new Date().getFullYear();
  const now = new Date().getFullYear();
  const years = Array.from({ length: Math.max(1, now - first + 1) }, (_, i) => now - i);

  return (
    <>
      <PageHeader title="Export dat" subtitle="Vaše data patří vám – kdykoli si je stáhnete" />
      {role !== "owner" ? (
        <Alert tone="warn">Export může stáhnout jen majitel účtu.</Alert>
      ) : (
        <div className="space-y-4">
          <Card>
            <h2 className="text-lg font-extrabold text-primary-900">Co v exportu najdete</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              <li>Tabulky pro Excel: klienti, objekty, zařízení, protokoly a jejich položky.</li>
              <li>Volitelně PDF všech protokolů za vybraný rok (nejvýš {EXPORT_LIMITS.maxPdfs} najednou).</li>
              <li>Vše v jednom souboru ZIP. Ukázková data se nevyváží.</li>
            </ul>
          </Card>
          <Card>
            <form action="/api/nastaveni/export" method="get" className="space-y-4">
              <label className="flex items-center gap-3 text-sm font-semibold">
                <input type="checkbox" name="pdf" value="1" defaultChecked className="size-5 accent-primary-700" />
                Přidat PDF protokolů za rok
              </label>
              <Select name="rok" defaultValue={String(now)} aria-label="Rok" className="max-w-40">
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </Select>
              <Button type="submit">
                <Download aria-hidden /> Stáhnout ZIP
              </Button>
              <p className="text-sm text-muted-foreground">Příprava může trvat až minutu. Soubor se pak stáhne sám.</p>
            </form>
          </Card>
        </div>
      )}
    </>
  );
}
