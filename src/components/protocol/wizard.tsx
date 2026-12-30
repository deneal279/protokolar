"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle, Building2, Check, CheckCheck, ChevronRight, CloudOff, Loader2, MapPin, Plus, Sparkles,
} from "lucide-react";
import type { TemplateConfig } from "@/templates/types";
import type { ProtocolItem } from "@/lib/protocol/types";
import { getTemplate } from "@/templates";
import { addMonths } from "@/lib/datetime";
import { countResults, defaultConclusion, equipmentTitle, itemLabel } from "@/lib/protocol/summary";
import { validateProtocol, type Problem } from "@/lib/protocol/validate";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useProtocolState, type DraftFields, type SaveStatus } from "./use-protocol-state";
import { ItemEditor, ResultButtons } from "./item-editor";
import { FieldInput } from "./field-input";
import { compressImage, randomId, uploadFile } from "./photo-utils";
import { addPhotoAction, deletePhotoAction } from "@/lib/actions/protocols";
import type { PhotoView } from "./photos";
import { SignStep, type SignatureView } from "./sign-step";

export interface WizardProps {
  protocol: { id: string; number: string; template: string; updated_at: string; version: number };
  client: { name: string; email: string | null } | null;
  site: { id: string; name: string; address: string } | null;
  fields: DraftFields;
  items: ProtocolItem[];
  photos: PhotoView[];
  signatures: SignatureView[];
  orgId: string;
  canUseAi: boolean;
  technician: { name: string; certificate: string | null; signaturePath: string | null; signatureUrl: string | null };
}


export function ProtocolWizard(props: WizardProps) {
  const tpl = getTemplate(props.protocol.template) as TemplateConfig;
  const router = useRouter();
  const st = useProtocolState(props.protocol.id, props.fields, props.items, props.protocol.updated_at);
  const prevDate = useRef(props.fields.inspection_date);
  const [step, setStep] = useState(1);
  const [photos, setPhotos] = useState<PhotoView[]>(props.photos);
  const [openItem, setOpenItem] = useState<string | null>(null);
  const [confirmAllOk, setConfirmAllOk] = useState(false);
  const [problems, setProblems] = useState<Problem[]>([]);

  const counts = countResults(st.items);
  const allProblems = useMemo(
    () => validateProtocol(tpl, { ...st.fields }, st.items),
    [tpl, st.fields, st.items],
  );

  function go(n: number) {
    if (n > step) {
      const blocking = allProblems.filter((p) => (step === 1 ? p.step === "items" : step === 2 ? p.step === "review" : false));
      if (blocking.length) {
        setProblems(blocking);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    }
    setProblems([]);
    if (n === 2 && !st.fields.data.zaver) {
      st.updateFields((f) => ({ data: { ...f.data, zaver: defaultConclusion(tpl, st.items) } }));
    }
    setStep(n);
    window.scrollTo({ top: 0 });
  }

  function addItem() {
    const id = randomId();
    st.addItem({
      id,
      equipment_id: null,
      position: st.items.length,
      result: null,
      data: { inventarni_cislo: String(st.items.length + 1) },
      ai_meta: {},
      defects: [],
      note: null,
    });
    setOpenItem(id);
  }

  async function uploadPhotos(files: File[], kind: string, itemId: string | null): Promise<PhotoView[]> {
    // Položka musí nejdřív existovat na serveru
    if (!(await st.flush())) throw new Error("Bez připojení nejde fotku nahrát. Zkuste to prosím, až bude signál.");
    const out: PhotoView[] = [];
    for (const file of files) {
      const { blob, width, height } = await compressImage(file);
      const path = `${props.orgId}/photos/${props.protocol.id}/${randomId()}.jpg`;
      await uploadFile(path, blob, "image/jpeg");
      const res = await addPhotoAction({ protocol_id: props.protocol.id, item_id: itemId, path, kind, width, height });
      if (!res.ok) throw new Error(res.error);
      const photo: PhotoView = { id: res.id, item_id: itemId, path, url: URL.createObjectURL(blob), kind, caption: null };
      out.push(photo);
      setPhotos((p) => [...p, photo]);
    }
    return out;
  }

  async function deletePhoto(id: string) {
    const res = await deletePhotoAction(id).catch(() => ({ ok: false }));
    if (res.ok) setPhotos((p) => p.filter((x) => x.id !== id));
    else window.alert("Fotku se nepodařilo smazat. Zkuste to prosím znovu.");
  }

  /** Změna data kontroly posune i termín příští, pokud ho technik nezměnil ručně. */
  function setInspectionDate(date: string) {
    st.updateFields((f) => {
      const m = tpl.nextDue.months;
      const untouched = !!m && !!f.inspection_date && f.next_due_date === addMonths(f.inspection_date, m);
      const auto = !!m && !!date && (untouched || (!f.inspection_date && f.next_due_date === addMonths(prevDate.current, m)));
      if (f.inspection_date) prevDate.current = f.inspection_date;
      return { inspection_date: date, ...(auto ? { next_due_date: addMonths(date, m!) } : {}) };
    });
  }

  const current = st.items.find((i) => i.id === openItem);
  const eq = tpl.equipment;
  const STEPS = ["Klient", eq?.texts.step ?? "Údaje", "Shrnutí", "Podpis"];

  return (
    <div className="-mx-4 -mt-6 sm:mx-0 sm:mt-0">
      {/* Ukazatel postupu */}
      <div className="sticky top-14 z-20 border-b bg-white px-4 py-3 lg:top-0">
        <div className="flex items-center justify-between gap-3">
          <p className="truncate text-sm font-semibold text-primary-900">
            {tpl.meta.name} · {props.protocol.number}
            {props.protocol.version > 1 ? ` (oprava v${props.protocol.version})` : ""}
          </p>
          <SaveIndicator status={st.status} />
        </div>
        <ol className="mt-2 grid grid-cols-4 gap-1.5" aria-label="Postup">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => (i < step ? go(i) : undefined)}
                className={cn(
                  "w-full text-left text-xs font-semibold",
                  i === step ? "text-primary-900" : i < step ? "text-primary-600" : "text-muted-foreground",
                )}
                aria-current={i === step ? "step" : undefined}
              >
                <span className={cn("mb-1 block h-1.5 rounded-full", i <= step ? "bg-accent-600" : "bg-border")} />
                {s}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="space-y-5 px-4 pt-5 pb-32 sm:px-0">
        {problems.length > 0 && (
          <Alert tone="warn">
            <p className="mb-1 flex items-center gap-2 font-bold"><AlertTriangle className="size-4" /> Ještě doplňte:</p>
            <ul className="list-disc pl-5">
              {problems.slice(0, 8).map((p, i) => (
                <li key={i}>
                  {p.itemId ? (
                    <button type="button" className="text-left underline" onClick={() => setOpenItem(p.itemId!)}>{p.message}</button>
                  ) : (
                    p.message
                  )}
                </li>
              ))}
              {problems.length > 8 && <li>a další ({problems.length - 8})</li>}
            </ul>
          </Alert>
        )}

        {step === 0 && (
          <section className="space-y-4">
            <div className="rounded-2xl border bg-white p-4">
              <p className="flex items-center gap-2 font-bold text-primary-900"><Building2 className="size-5 text-primary-600" />{props.client?.name ?? "Bez klienta"}</p>
              {props.site && (
                <p className="mt-1 flex items-center gap-2 text-muted-foreground"><MapPin className="size-4" />{props.site.name}{props.site.address ? `, ${props.site.address}` : ""}</p>
              )}
            </div>
            <div className="rounded-2xl border bg-white p-4">
              <Label htmlFor="inspection_date">{tpl.dateLabel}</Label>
              <Input id="inspection_date" type="date" value={st.fields.inspection_date} onChange={(e) => setInspectionDate(e.target.value)} />
            </div>
          </section>
        )}

        {step === 1 && tpl.equipment && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-extrabold text-primary-900">
                {tpl.equipment.plural[0].toUpperCase() + tpl.equipment.plural.slice(1)} ({st.items.length})
              </h2>
              <p className="text-sm text-muted-foreground">
                Zkontrolováno {st.items.length - counts.pending}/{st.items.length}
              </p>
            </div>
            {st.items.length === 0 && (
              <div className="rounded-2xl border bg-white p-6 text-center">
                <p className="font-bold text-primary-900">Seznam je zatím prázdný</p>
                <p className="mt-1 text-muted-foreground">{tpl.equipment.texts.emptyHint}</p>
              </div>
            )}
            <ul className="space-y-2">
              {st.items.map((it, idx) => {
                const yellow = Object.entries(it.ai_meta).some(([, m]) => m.confidence === "low" && !m.confirmed);
                return (
                  <li key={it.id} className={cn("rounded-2xl border bg-white p-3", it.result === "defect" && "border-warn-300", it.result === "retired" && "border-danger-600/40")}>
                    <button type="button" onClick={() => setOpenItem(it.id)} className="mb-2 flex w-full items-center gap-3 text-left">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-50 font-bold text-primary-800">
                        {String(it.data.inventarni_cislo || idx + 1)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{equipmentTitle(tpl, it.data)}</span>
                        <span className="block truncate text-sm text-muted-foreground">{String(it.data[tpl.equipment!.subtitleField ?? "umisteni"] ?? "")}</span>
                      </span>
                      {yellow && <span className="rounded-full bg-warn-100 px-2 py-0.5 text-xs font-bold text-warn-700">ověřit</span>}
                      {it.defects.length > 0 && <span className="rounded-full bg-warn-100 px-2 py-0.5 text-xs font-bold text-warn-700">{it.defects.length}× závada</span>}
                      <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                    </button>
                    <ResultButtons
                      tpl={tpl}
                      compact
                      value={it.result}
                      onChange={(r) => {
                        st.updateItem(it.id, (i) => ({ result: r, defects: r === "ok" || r === "missing" ? [] : i.defects }));
                        if (r === "defect" || r === "retired") setOpenItem(it.id);
                      }}
                    />
                  </li>
                );
              })}
            </ul>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button variant="outline" onClick={addItem} className="h-14">
                <Plus /> {tpl.equipment.texts.add}
              </Button>
              {counts.pending > 0 && st.items.length > 0 && tpl.equipment.texts.bulkOk && (
                <Button variant="outline" onClick={() => setConfirmAllOk(true)} className="h-14 border-ok-600 text-ok-700">
                  <CheckCheck /> Zbývající ({counts.pending}) {tpl.equipment.texts.bulkOk}
                </Button>
              )}
            </div>
          </section>
        )}

        {step === 2 && (
          <ReviewStep tpl={tpl} st={st} canUseAi={props.canUseAi} protocolId={props.protocol.id} setInspectionDate={setInspectionDate} />
        )}

        {step === 3 && (
          <SignStep
            parties={tpl.parties}
            protocolId={props.protocol.id}
            orgId={props.orgId}
            technician={props.technician}
            initial={props.signatures}
            customerAbsent={st.fields.customer_absent}
            customerAbsentNote={st.fields.customer_absent_note}
            onAbsentChange={(absent, note) => st.updateFields({ customer_absent: absent, customer_absent_note: note })}
            flush={st.flush}
            onSigned={() => router.refresh()}
            defaultCustomerName={props.client?.name ?? ""}
          />
        )}
      </div>

      {/* Hlavní akce dole */}
      {step < 3 && !openItem && (
        <div className="pb-safe fixed inset-x-0 bottom-16 z-30 border-t bg-white p-3 lg:bottom-0 lg:left-64">
          <div className="mx-auto flex max-w-5xl gap-2">
            {step > 0 && (
              <Button variant="outline" className="h-14" onClick={() => go(step - 1)}>
                Zpět
              </Button>
            )}
            <Button className="h-14 flex-1 text-lg" onClick={() => go(step + 1)}>
              {step === 0 ? "Pokračovat" : step === 1 ? "Pokračovat ke shrnutí" : "Pokračovat k podpisu"}
            </Button>
          </div>
        </div>
      )}

      {current && (
        <ItemEditor
          tpl={tpl}
          item={current}
          index={st.items.findIndex((i) => i.id === current.id)}
          photos={photos.filter((p) => p.item_id === current.id)}
          protocolId={props.protocol.id}
          canUseAi={props.canUseAi}
          onChange={(patch) => st.updateItem(current.id, patch)}
          onClose={() => setOpenItem(null)}
          onDelete={() => {
            if (window.confirm(`Odebrat „${itemLabel(tpl, current.data, st.items.indexOf(current))}“ z protokolu?`)) {
              st.removeItem(current.id);
              setOpenItem(null);
            }
          }}
          onUploadPhotos={(files, kind) => uploadPhotos(files, kind, current.id)}
          onDeletePhoto={deletePhoto}
        />
      )}

      {confirmAllOk && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/40 sm:place-items-center" role="dialog" aria-modal="true">
          <div className="pb-safe w-full rounded-t-3xl bg-white p-6 sm:max-w-md sm:rounded-3xl">
            <p className="text-lg font-bold text-primary-900">Označit zbývající ({counts.pending}) jako „{tpl.equipment?.texts.bulkOk}“?</p>
            <p className="mt-1 text-muted-foreground">Potvrzujete, že jste je zkontrolovali a jsou bez závad.</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => setConfirmAllOk(false)}>Zrušit</Button>
              <Button
                onClick={() => {
                  st.bulkUpdateItems((i) => (i.result ? null : { result: "ok", defects: [] }));
                  setConfirmAllOk(false);
                }}
              >
                <Check /> Ano, označit
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === "saving")
    return <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground"><Loader2 className="size-3.5 animate-spin" /> Ukládám…</span>;
  if (status === "offline")
    return <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-warn-700"><CloudOff className="size-3.5" /> Uloženo v telefonu</span>;
  if (status === "error")
    return <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-danger-700"><CloudOff className="size-3.5" /> Zkusím uložit znovu</span>;
  return <span className="flex shrink-0 items-center gap-1 text-xs text-ok-700"><Check className="size-3.5" /> Uloženo</span>;
}

function ReviewStep({
  tpl,
  st,
  canUseAi,
  protocolId,
  setInspectionDate,
}: {
  tpl: TemplateConfig;
  st: ReturnType<typeof useProtocolState>;
  canUseAi: boolean;
  protocolId: string;
  setInspectionDate: (date: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "warn" | "danger"; text: string } | null>(null);
  const counts = countResults(st.items);
  const defects = st.items.flatMap((it, idx) => it.defects.map((d) => ({ it, idx, d })));

  async function fillAi() {
    setBusy(true);
    setMsg(null);
    try {
      if (!(await st.flush())) throw new Error("Změny se ještě neuložily. Zkuste to prosím, až bude signál.");
      const res = await fetch("/api/ai/fill", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ protocolId }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      st.updateFields((f) => {
        const data = { ...f.data };
        const ai_meta = { ...f.ai_meta };
        for (const [k, r] of Object.entries(j.fields as Record<string, { value: unknown; confidence: "high" | "low"; source: string | null }>)) {
          if (r.value === null) continue;
          data[k] = r.value;
          ai_meta[k] = { confidence: r.confidence, source: r.source, confirmed: false };
        }
        return { data, ai_meta };
      });
      setMsg({ tone: "ok", text: "AI navrhla texty. Přečtěte si je a případně upravte; žlutá pole potvrďte." });
    } catch (e) {
      setMsg({ tone: "danger", text: e instanceof Error && e.message ? e.message : "Návrh se nepovedl. Vyplňte prosím ručně." });
    } finally {
      setBusy(false);
    }
  }

  /** Náhled ukazuje údaje ze serveru → nejdřív uložit. Okno otevřít hned, jinak ho telefon zablokuje. */
  async function openPreview() {
    const win = window.open("about:blank", "_blank");
    const url = `/api/protokoly/${protocolId}/pdf`;
    if (await st.flush()) {
      if (win) win.location.href = url;
      else window.location.href = url;
    } else {
      win?.close();
      setMsg({ tone: "warn", text: "Změny se ještě neuložily. Náhled otevřete, až bude signál." });
    }
  }

  return (
    <section className="space-y-5">
      <h2 className="text-xl font-extrabold text-primary-900">Shrnutí a závěr</h2>
      {tpl.equipment && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { l: "V pořádku", v: counts.ok, c: "text-ok-700" },
            { l: "Se závadou", v: counts.defect, c: "text-warn-700" },
            { l: "Vyřazeno", v: counts.retired, c: "text-danger-700" },
            { l: "Nenalezeno", v: counts.missing, c: "text-muted-foreground" },
          ].map((x) => (
            <div key={x.l} className="rounded-2xl border bg-white p-4">
              <p className={cn("text-3xl font-extrabold", x.c)}>{x.v}</p>
              <p className="text-sm text-muted-foreground">{x.l}</p>
            </div>
          ))}
        </div>
      )}
      {defects.length > 0 && (
        <div className="rounded-2xl border bg-white p-4">
          <h3 className="mb-2 font-bold text-primary-900">Závady</h3>
          <ul className="space-y-2 text-sm">
            {defects.map(({ it, idx, d }, k) => (
              <li key={k} className="border-l-4 border-accent-500 pl-3">
                <b>{itemLabel(tpl, it.data, idx)}</b>{it.data.umisteni && !tpl.equipment?.texts.item.includes("{umisteni}") ? ` (${String(it.data.umisteni)})` : ""}: {d.description || d.label}
                {d.measure && <span className="block text-muted-foreground">Opatření: {d.measure}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {canUseAi && (
        <div className="rounded-2xl bg-primary-50 p-4">
          <p className="mb-3 text-sm text-primary-900">
            AI navrhne texty (závěr, doporučení…) z výsledků, závad a poznámek. Vy je pak jen zkontrolujete.
          </p>
          <Button variant="primary" onClick={fillAi} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} {busy ? "AI připravuje návrh…" : "Navrhnout pomocí AI"}
          </Button>
        </div>
      )}
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}

      {tpl.sections.map((sec) => (
        <div key={sec.key} className="rounded-2xl border bg-white p-4">
          <h3 className="font-bold text-primary-900">{sec.title}</h3>
          {sec.description && <p className="mt-1 text-sm text-muted-foreground">{sec.description}</p>}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {sec.fields.map((f) => (
                <FieldInput
                  key={f.key}
                  field={f}
                  value={st.fields.data[f.key]}
                  meta={st.fields.ai_meta[f.key]}
                  onChange={(v) =>
                    st.updateFields((p) => ({
                      data: { ...p.data, [f.key]: v },
                      ai_meta: p.ai_meta[f.key] ? { ...p.ai_meta, [f.key]: { ...p.ai_meta[f.key], confirmed: true } } : p.ai_meta,
                    }))
                  }
                  onConfirm={() => st.updateFields((p) => ({ ai_meta: { ...p.ai_meta, [f.key]: { ...p.ai_meta[f.key], confirmed: true } } }))}
                />
            ))}
          </div>
        </div>
      ))}

      <div className="grid gap-4 rounded-2xl border bg-white p-4 sm:grid-cols-2">
        {tpl.nextDue.months !== null && (
        <div>
          <Label htmlFor="next_due_date">Termín příští kontroly</Label>
          <Input id="next_due_date" type="date" value={st.fields.next_due_date ?? ""} onChange={(e) => st.updateFields({ next_due_date: e.target.value || null })} />
          <p className="mt-1 text-sm text-muted-foreground">Klientovi i vám včas připomeneme.</p>
        </div>
        )}
        <div>
          <Label htmlFor="inspection_date2">{tpl.dateLabel}</Label>
          <Input id="inspection_date2" type="date" value={st.fields.inspection_date} onChange={(e) => setInspectionDate(e.target.value)} />
        </div>
      </div>
      <button type="button" className="inline-flex min-h-12 items-center font-semibold text-primary-600 underline" onClick={openPreview}>
        Náhled PDF
      </button>
    </section>
  );
}
