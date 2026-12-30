import type { Metadata } from "next";
import { Archive, Search } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ProtocolList, PROTOCOL_ROW_SELECT, type ProtocolRow } from "@/components/protocol/protocol-list";
import { searchTerm } from "@/lib/format";
import { templateList } from "@/templates";

export const metadata: Metadata = { title: "Archiv" };

const selectCls = "h-12 rounded-xl border-2 bg-white px-3 text-base";

export default async function ArchivPage({ searchParams }: PageProps<"/app/archiv">) {
  const { supabase } = await getAppContext();
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const q = searchTerm(str("q"));
  const template = str("obor");
  const status = str("stav");
  const year = str("rok");

  let query = supabase.from("protocols").select(PROTOCOL_ROW_SELECT).order("inspection_date", { ascending: false }).order("number", { ascending: false }).limit(200);
  if (template) query = query.eq("template", template);
  if (status === "rozpracovane") query = query.eq("status", "draft");
  if (status === "podepsane") query = query.eq("status", "signed");
  if (status === "odeslane") query = query.eq("status", "sent");
  if (/^\d{4}$/.test(year)) query = query.gte("inspection_date", `${year}-01-01`).lte("inspection_date", `${year}-12-31`);
  if (q) {
    // číslo protokolu nebo klient / objekt
    const [{ data: c }, { data: s }] = await Promise.all([
      supabase.from("clients").select("id").ilike("name", `%${q}%`).limit(50),
      supabase.from("sites").select("id").or(`name.ilike.%${q}%,street.ilike.%${q}%,city.ilike.%${q}%`).limit(50),
    ]);
    const ors = [`number.ilike.%${q}%`];
    if (c?.length) ors.push(`client_id.in.(${c.map((x) => x.id).join(",")})`);
    if (s?.length) ors.push(`site_id.in.(${s.map((x) => x.id).join(",")})`);
    query = query.or(ors.join(","));
  }
  const { data } = await query;
  const rows = (data ?? []) as unknown as ProtocolRow[];
  const thisYear = new Date().getFullYear();
  const filtered = Boolean(q || template || status || year);

  return (
    <>
      <PageHeader title="Archiv" subtitle="Všechny vaše protokoly" />
      <form className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto]" role="search">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Číslo, klient, adresa…" className="pl-12" aria-label="Hledat" />
        </div>
        <select name="obor" defaultValue={template} className={selectCls} aria-label="Obor">
          <option value="">Všechny obory</option>
          {templateList().map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
        </select>
        <select name="stav" defaultValue={status} className={selectCls} aria-label="Stav">
          <option value="">Všechny stavy</option>
          <option value="rozpracovane">Rozpracované</option>
          <option value="podepsane">Podepsané</option>
          <option value="odeslane">Odeslané</option>
        </select>
        <select name="rok" defaultValue={year} className={selectCls} aria-label="Rok">
          <option value="">Všechny roky</option>
          {[0, 1, 2, 3].map((i) => <option key={i} value={thisYear - i}>{thisYear - i}</option>)}
        </select>
        <Button variant="primary">Filtrovat</Button>
      </form>
      {rows.length === 0 ? (
        <EmptyState
          icon={<Archive />}
          title={filtered ? "Nic jsme nenašli" : "Archiv je prázdný"}
          text={filtered ? "Zkuste upravit filtr." : "Hotové protokoly se tu objeví automaticky."}
        />
      ) : (
        <>
          <p className="mb-2 text-sm text-muted-foreground">{rows.length === 200 ? "Zobrazeno prvních 200" : `Celkem ${rows.length}`}</p>
          <ProtocolList rows={rows} />
        </>
      )}
    </>
  );
}
