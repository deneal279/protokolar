import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CheckCircle2, Copy, Download, FileText, History, PenLine, Trash2 } from "lucide-react";
import { getAppContext } from "@/lib/session";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/badges";
import { Alert, Card, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { ProtocolWizard } from "@/components/protocol/wizard";
import { SendForm } from "@/components/protocol/send-form";
import type { PhotoView } from "@/components/protocol/photos";
import type { SignatureView } from "@/components/protocol/sign-step";
import { createRevisionAction, deleteDraftAction, duplicateProtocolAction } from "@/lib/actions/protocols";
import { defaultEmailText } from "@/lib/email/protocol-email";
import { resultsSummary } from "@/lib/protocol/summary";
import type { Protocol, ProtocolItem } from "@/lib/protocol/types";
import { address } from "@/lib/format";
import { formatDate } from "@/lib/utils";
import { getTemplate } from "@/templates";

export const metadata: Metadata = { title: "Protokol" };

async function signedUrls(supabase: Awaited<ReturnType<typeof getAppContext>>["supabase"], paths: string[]) {
  if (!paths.length) return new Map<string, string>();
  const { data } = await supabase.storage.from("files").createSignedUrls(paths, 60 * 60);
  return new Map((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path ?? "", d.signedUrl]));
}

export default async function ProtokolPage({ params }: PageProps<"/app/protokoly/[id]">) {
  const { id } = await params;
  const { supabase, org, profile, user, access } = await getAppContext();
  const { data: protocol } = await supabase.from("protocols").select("*").eq("id", id).maybeSingle<Protocol>();
  if (!protocol) notFound();
  const tpl = getTemplate(protocol.template);
  if (!tpl) notFound();

  const [{ data: client }, { data: site }] = await Promise.all([
    protocol.client_id ? supabase.from("clients").select("id, name, email").eq("id", protocol.client_id).maybeSingle() : Promise.resolve({ data: null }),
    protocol.site_id ? supabase.from("sites").select("id, name, street, city, zip").eq("id", protocol.site_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  // ------------------------------------------------------------- rozpracovaný
  if (protocol.status === "draft") {
    const [{ data: items }, { data: photos }, { data: sigs }] = await Promise.all([
      supabase.from("protocol_items").select("*").eq("protocol_id", id).order("position"),
      supabase.from("photos").select("id, item_id, path, kind, caption").eq("protocol_id", id).order("created_at"),
      supabase.from("signatures").select("role, name, path").eq("protocol_id", id),
    ]);
    const urls = await signedUrls(supabase, [
      ...(photos ?? []).map((p) => p.path),
      ...(sigs ?? []).map((s) => s.path),
      ...(profile.signature_path ? [profile.signature_path] : []),
    ]);
    const photoViews: PhotoView[] = (photos ?? []).map((p) => ({ ...p, url: urls.get(p.path) ?? "" }));
    const sigViews: SignatureView[] = (sigs ?? []).map((s) => ({ role: s.role, name: s.name, url: urls.get(s.path) ?? null }));

    return (
      <>
        {!access.canCreate && (
          <Alert tone="warn" className="mb-4">Účet je jen pro čtení – protokol nejde dokončit. <Link href="/app/nastaveni/predplatne" className="underline">Vybrat tarif</Link></Alert>
        )}
        <ProtocolWizard
          protocol={{ id, number: protocol.number, template: protocol.template, updated_at: protocol.updated_at, version: protocol.version }}
          client={client ? { name: client.name, email: client.email } : null}
          site={site ? { id: site.id, name: site.name, address: address(site) } : null}
          fields={{
            data: protocol.data ?? {},
            ai_meta: protocol.ai_meta ?? {},
            inspection_date: protocol.inspection_date,
            next_due_date: protocol.next_due_date,
            customer_absent: protocol.customer_absent,
            customer_absent_note: protocol.customer_absent_note,
          }}
          items={(items ?? []) as ProtocolItem[]}
          photos={photoViews}
          signatures={sigViews}
          orgId={org.id}
          canUseAi={access.canCreate}
          technician={{
            name: profile.full_name || user.email || "Technik",
            certificate: profile.certificates?.[protocol.template] || profile.certificate_number,
            signaturePath: profile.signature_path,
            signatureUrl: profile.signature_path ? urls.get(profile.signature_path) ?? null : null,
          }}
        />
        <form action={deleteDraftAction} className="mt-8 border-t pt-4 pb-24 text-center">
          <input type="hidden" name="id" value={id} />
          <ConfirmButton
            question="Opravdu smazat rozpracovaný protokol včetně fotek? Nejde to vrátit."
            className="inline-flex min-h-12 items-center gap-2 text-sm text-danger-700 underline"
          >
            <Trash2 className="size-4" /> Smazat rozpracovaný protokol
          </ConfirmButton>
        </form>
      </>
    );
  }

  // ------------------------------------------------------------- podepsaný
  const [{ data: items }, { data: versions }, { data: orgRow }] = await Promise.all([
    supabase.from("protocol_items").select("position, result, data, defects").eq("protocol_id", id),
    supabase.from("protocols").select("id, number, version, status, signed_at").eq("number", protocol.number).eq("template", protocol.template).order("version"),
    supabase.from("organizations").select("email_settings").eq("id", org.id).single(),
  ]);
  const { subject, body } = defaultEmailText(protocol, (orgRow?.email_settings ?? null) as Record<string, string> | null, {
    technik: protocol.snapshot?.technician?.name ?? profile.full_name ?? "",
    firma: org.name,
    objekt: [site?.name, address(site)].filter(Boolean).join(", "),
  });
  const newer = (versions ?? []).filter((v) => v.version > protocol.version);

  return (
    <>
      <PageHeader title={`Protokol ${protocol.number}`} subtitle={`${tpl.meta.name} · ${client?.name ?? ""}`} />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <StatusBadge status={protocol.status} />
        {protocol.version > 1 && <span className="text-sm text-muted-foreground">verze {protocol.version}</span>}
        <span className="text-sm text-muted-foreground">podepsáno {formatDate(protocol.signed_at)}</span>
      </div>
      {newer.length > 0 && (
        <Alert tone="warn" className="mb-5">
          Existuje novější verze tohoto protokolu:{" "}
          {newer.map((v) => <Link key={v.id} href={`/app/protokoly/${v.id}`} className="underline">verze {v.version}</Link>)}
        </Alert>
      )}
      {protocol.status === "signed" && (
        <Alert tone="ok" className="mb-5">
          <span className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-5" /> Protokol je podepsaný a uložený v archivu.</span>
          Teď ho pošlete zákazníkovi.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1fr]">
        <Card>
          <CardTitle className="mb-3">Odeslat zákazníkovi</CardTitle>
          <SendForm id={id} to={client?.email ?? ""} subject={subject} body={body} sentTo={protocol.sent_to} />
        </Card>
        <div className="space-y-6">
          <Card>
            <CardTitle className="mb-3">PDF protokolu</CardTitle>
            <div className="mb-4 grid grid-cols-2 gap-2">
              <a href={`/api/protokoly/${id}/pdf`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>
                <FileText /> Otevřít
              </a>
              <a href={`/api/protokoly/${id}/pdf?stahnout`} className={buttonVariants({ variant: "outline" })}>
                <Download /> Stáhnout
              </a>
            </div>
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Objekt</dt>
              <dd>{site ? <Link href={`/app/objekty/${site.id}`} className="underline">{site.name}</Link> : "–"}</dd>
              <dt className="text-muted-foreground">{tpl.dateLabel}</dt>
              <dd>{formatDate(protocol.inspection_date)}</dd>
              {tpl.nextDue.months !== null && (
                <>
                  <dt className="text-muted-foreground">Příští kontrola</dt>
                  <dd>{protocol.next_due_date ? formatDate(protocol.next_due_date) : "–"}</dd>
                </>
              )}
              {tpl.equipment && (
                <>
                  <dt className="text-muted-foreground">Výsledek</dt>
                  <dd>{resultsSummary(tpl, items ?? []) || "–"}</dd>
                </>
              )}
            </dl>
          </Card>
          <Card>
            <CardTitle className="mb-3">Další kroky</CardTitle>
            <div className="grid grid-cols-1 gap-2">
              {access.canCreate && (
                <form action={duplicateProtocolAction}>
                  <input type="hidden" name="id" value={id} />
                  <button className={buttonVariants({ variant: "outline", className: "h-auto min-h-12 w-full justify-start py-2 text-left whitespace-normal" })}>
                    <Copy /> {tpl.nextDue.months !== null ? "Nová kontrola stejného objektu" : "Nový protokol pro stejný objekt"}
                  </button>
                </form>
              )}
              {access.canCreate && newer.length === 0 && (
                <form action={createRevisionAction}>
                  <input type="hidden" name="id" value={id} />
                  <button className={buttonVariants({ variant: "ghost", className: "h-auto min-h-12 w-full justify-start py-2 text-left whitespace-normal" })}>
                    <PenLine /> Opravit chybu (vytvoří novou verzi)
                  </button>
                </form>
              )}
              {(versions?.length ?? 0) > 1 && (
                <div className="mt-2 text-sm">
                  <p className="mb-1 flex items-center gap-1 font-semibold"><History className="size-4" /> Verze</p>
                  {versions!.map((v) => (
                    <Link key={v.id} href={`/app/protokoly/${v.id}`} className={v.id === id ? "mr-3 font-bold" : "mr-3 underline"}>
                      v{v.version}{v.status === "draft" ? " (rozpracovaná)" : ""}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
