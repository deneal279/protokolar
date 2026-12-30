"use client";

import { useState } from "react";
import { ChevronLeft, Loader2, Sparkles, Trash2 } from "lucide-react";
import type { TemplateConfig } from "@/templates/types";
import type { Defect, FieldMeta, ItemResult, ProtocolItem } from "@/lib/protocol/types";
import { equipmentTitle, itemLabel } from "@/lib/protocol/summary";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FieldInput } from "./field-input";
import { PhotoButton, PhotoStrip, type PhotoView } from "./photos";
import { DictateButton } from "./dictation";

const toneCls = {
  ok: "border-ok-600 bg-ok-600 text-white",
  warn: "border-warn-700 bg-warn-300 text-primary-900",
  danger: "border-danger-600 bg-danger-600 text-white",
  muted: "border-primary-800 bg-primary-800 text-white",
};

export function ResultButtons({
  tpl,
  value,
  onChange,
  compact,
}: {
  tpl: TemplateConfig;
  value: ItemResult | null;
  onChange: (r: ItemResult) => void;
  compact?: boolean;
}) {
  return (
    <div
      className={cn("grid gap-1.5", compact && "gap-1")}
      style={{ gridTemplateColumns: `repeat(${tpl.equipment!.results.length}, minmax(0, 1fr))` }}
      role="radiogroup"
      aria-label="Výsledek"
    >
      {tpl.equipment!.results.map((r) => (
        <button
          key={r.value}
          type="button"
          role="radio"
          aria-checked={value === r.value}
          onClick={() => onChange(r.value)}
          className={cn(
            "rounded-xl border-2 font-semibold transition-colors",
            compact ? "h-12 px-1 text-xs" : "h-14 text-sm",
            value === r.value ? toneCls[r.tone] : "border-border bg-white text-foreground",
          )}
        >
          {compact ? r.short : r.label}
        </button>
      ))}
    </div>
  );
}

const uploadFailed = (e: unknown) => ({
  tone: "danger" as const,
  text: e instanceof Error && e.message.startsWith("Bez připojení") ? e.message : "Fotku se nepodařilo nahrát. Vyfoťte nebo vyberte ji prosím znovu.",
});

/** Detail jednoho přístroje: štítek + AI, údaje, výsledek, závady. Celá obrazovka na mobilu. */
export function ItemEditor({
  tpl,
  item,
  index,
  photos,
  onChange,
  onClose,
  onDelete,
  onUploadPhotos,
  onDeletePhoto,
  protocolId,
  canUseAi,
}: {
  tpl: TemplateConfig;
  item: ProtocolItem;
  index: number;
  photos: PhotoView[];
  onChange: (patch: Partial<ProtocolItem> | ((i: ProtocolItem) => Partial<ProtocolItem>)) => void;
  onClose: () => void;
  onDelete: () => void;
  onUploadPhotos: (files: File[], kind: "label" | "defect" | "general") => Promise<PhotoView[]>;
  onDeletePhoto: (id: string) => void;
  protocolId: string;
  canUseAi: boolean;
}) {
  const eq = tpl.equipment!;
  const [busy, setBusy] = useState<null | "label-upload" | "label-ai" | "defect-upload" | "general-upload" | `defect-ai-${number}`>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "warn" | "danger"; text: string } | null>(null);
  const labelPhotos = photos.filter((p) => p.kind === "label");
  const defectPhotos = photos.filter((p) => p.kind === "defect");

  function setField(key: string, v: unknown) {
    onChange((i) => ({
      data: { ...i.data, [key]: v },
      ai_meta: i.ai_meta[key] ? { ...i.ai_meta, [key]: { ...i.ai_meta[key], confirmed: true } } : i.ai_meta,
    }));
  }

  async function readLabel(paths: string[]) {
    if (!canUseAi) return;
    setBusy("label-ai");
    setMsg(null);
    try {
      const res = await fetch("/api/ai/label", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ template: tpl.meta.slug, protocolId, paths, notes: item.note ?? undefined }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      const fields = j.fields as Record<string, { value: unknown; confidence: "high" | "low"; source: string | null }>;
      let low = 0;
      onChange((i) => {
        const data = { ...i.data };
        const meta: Record<string, FieldMeta> = { ...i.ai_meta };
        for (const [k, r] of Object.entries(fields)) {
          const hasUserValue = data[k] !== undefined && data[k] !== null && data[k] !== "" && !i.ai_meta[k];
          if (hasUserValue) continue; // ručně zadané údaje nepřepisujeme
          if (r.value === null && (data[k] === undefined || data[k] === null || data[k] === "")) continue;
          data[k] = r.value;
          meta[k] = { confidence: r.confidence, source: r.source, confirmed: false };
          if (r.confidence === "low") low++;
        }
        return { data, ai_meta: meta };
      });
      setMsg(
        low
          ? { tone: "warn", text: `AI vyplnila údaje ze štítku. ${low} ${low === 1 ? "údaj je" : "údaje jsou"} žlutě – zkontrolujte je.` }
          : { tone: "ok", text: "AI vyplnila údaje ze štítku. Zkontrolujte je prosím." },
      );
    } catch (e) {
      setMsg({ tone: "danger", text: e instanceof Error && e.message ? e.message : "Štítek se nepodařilo přečíst. Vyplňte údaje ručně." });
    } finally {
      setBusy(null);
    }
  }

  async function labelPhoto(files: File[]) {
    setBusy("label-upload");
    setMsg(null);
    try {
      const uploaded = await onUploadPhotos(files, "label");
      if (uploaded.length) await readLabel([...labelPhotos, ...uploaded].slice(-3).map((p) => p.path));
    } catch (e) {
      setMsg(uploadFailed(e));
    } finally {
      setBusy((b) => (b === "label-upload" ? null : b));
    }
  }

  function toggleDefect(code: string) {
    const d = eq.defects.find((x) => x.code === code)!;
    onChange((i) => {
      const exists = i.defects.find((x) => x.code === code);
      const defects = exists
        ? i.defects.filter((x) => x.code !== code)
        : [...i.defects, { code, label: d.label, description: "", measure: d.measure, deadline: null } as Defect];
      return { defects, result: defects.length && (!i.result || i.result === "ok") ? "defect" : i.result };
    });
  }

  function updateDefect(idx: number, patch: Partial<Defect>) {
    onChange((i) => ({ defects: i.defects.map((d, k) => (k === idx ? { ...d, ...patch } : d)) }));
  }

  async function suggestDefect(idx: number) {
    const d = item.defects[idx];
    setBusy(`defect-ai-${idx}`);
    setMsg(null);
    try {
      const res = await fetch("/api/ai/defect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          template: tpl.meta.slug,
          protocolId,
          defectCodes: [d.code],
          note: [d.description, item.note].filter(Boolean).join("\n") || undefined,
          equipment: `${equipmentTitle(tpl, item.data)}, umístění: ${item.data.umisteni ?? "neuvedeno"}`,
          paths: defectPhotos.slice(-3).map((p) => p.path),
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      updateDefect(idx, { description: j.description, measure: j.measure });
      if (j.confidence === "low") setMsg({ tone: "warn", text: "AI si u formulace není jistá – zkontrolujte ji prosím." });
    } catch (e) {
      setMsg({ tone: "danger", text: e instanceof Error && e.message ? e.message : "Návrh se nepovedl. Napište závadu ručně." });
    } finally {
      setBusy(null);
    }
  }

  const label = itemLabel(tpl, item.data, index);
  const generalPhotos = photos.filter((p) => p.kind === "general");

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-muted" role="dialog" aria-modal="true" aria-label={label}>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-white px-2">
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Zpět na seznam">
          <ChevronLeft className="size-7!" />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-primary-900">{label}</p>
          <p className="truncate text-sm text-muted-foreground">{equipmentTitle(tpl, item.data)}</p>
        </div>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5 pb-32">
        {/* Štítek + AI */}
        {eq.labelPhoto && (
        <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
          <h3 className="font-bold text-primary-900">{eq.labelPhoto.title}</h3>
          <p className="text-sm text-muted-foreground">{eq.labelPhoto.hint}</p>
          <div className="flex flex-wrap gap-2">
            <PhotoButton
              onFiles={labelPhoto}
              label={labelPhotos.length ? "Vyfotit znovu" : "Vyfotit štítek"}
              variant={labelPhotos.length ? "outline" : "accent"}
              busy={busy === "label-upload" || busy === "label-ai"}
            />
            {labelPhotos.length > 0 && canUseAi && (
              <Button type="button" variant="ghost" onClick={() => readLabel(labelPhotos.slice(-3).map((p) => p.path))} disabled={!!busy}>
                <Sparkles /> Přečíst znovu
              </Button>
            )}
          </div>
          {busy === "label-ai" && (
            <p className="flex items-center gap-2 font-medium text-primary-700">
              <Loader2 className="size-5 animate-spin" /> AI čte štítek…
            </p>
          )}
          <PhotoStrip photos={labelPhotos} onDelete={onDeletePhoto} />
          {!canUseAi && <p className="text-sm text-muted-foreground">AI je v režimu jen pro čtení vypnutá.</p>}
        </section>
        )}

        {eq.generalPhotos && (
          <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
            <h3 className="font-bold text-primary-900">{eq.generalPhotos.title}</h3>
            <p className="text-sm text-muted-foreground">{eq.generalPhotos.hint}</p>
            <PhotoButton
              label="Přidat fotky"
              busy={busy === "general-upload"}
              onFiles={async (files) => {
                setBusy("general-upload");
                try {
                  await onUploadPhotos(files, "general");
                } catch (e) {
                  setMsg(uploadFailed(e));
                } finally {
                  setBusy(null);
                }
              }}
            />
            <PhotoStrip photos={generalPhotos} onDelete={onDeletePhoto} />
          </section>
        )}

        {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}

        {/* Výsledek */}
        <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
          <h3 className="font-bold text-primary-900">Výsledek</h3>
          <ResultButtons
            tpl={tpl}
            value={item.result}
            onChange={(r) => onChange((i) => ({ result: r, defects: r === "ok" || r === "missing" ? [] : i.defects }))}
          />
        </section>

        {/* Závady */}
        {(item.result === "defect" || item.result === "retired") && (
          <section className="space-y-4 rounded-2xl border-2 border-warn-300 bg-white p-4 shadow-sm">
            <h3 className="font-bold text-primary-900">Závada</h3>
            <div className="flex flex-wrap gap-2">
              {eq.defects.map((d) => {
                const on = item.defects.some((x) => x.code === d.code);
                return (
                  <button
                    key={d.code}
                    type="button"
                    onClick={() => toggleDefect(d.code)}
                    aria-pressed={on}
                    className={cn(
                      "min-h-11 rounded-full border-2 px-3 py-1.5 text-left text-sm font-medium",
                      on ? "border-warn-700 bg-warn-100 text-warn-700" : "border-border bg-white",
                    )}
                  >
                    {d.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() =>
                  onChange((i) => ({
                    defects: [...i.defects, { code: `jine-${Date.now()}`, label: "Jiná závada", description: "", measure: "", deadline: null }],
                    result: i.result ?? "defect",
                  }))
                }
                className="min-h-11 rounded-full border-2 border-dashed px-3 text-sm font-medium"
              >
                + Jiná
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PhotoButton
                label="Fotka závady"
                busy={busy === "defect-upload"}
                onFiles={async (files) => {
                  setBusy("defect-upload");
                  try {
                    await onUploadPhotos(files, "defect");
                  } catch (e) {
                    setMsg(uploadFailed(e));
                  } finally {
                    setBusy(null);
                  }
                }}
              />
            </div>
            <PhotoStrip photos={defectPhotos} onDelete={onDeletePhoto} />
            {item.defects.map((d, idx) => (
              <div key={d.code} className="space-y-3 rounded-xl bg-muted p-3">
                <p className="font-semibold">{d.label}</p>
                {d.code.startsWith("jine-") && (
                  <Input value={d.label === "Jiná závada" ? "" : d.label} placeholder="Název závady" onChange={(e) => updateDefect(idx, { label: e.target.value || "Jiná závada" })} />
                )}
                <div>
                  <Label htmlFor={`dd-${idx}`}>Popis závady</Label>
                  <div className="flex items-start gap-2">
                    <Textarea id={`dd-${idx}`} rows={2} value={d.description} placeholder="Stačí pár slov, AI je učeše" onChange={(e) => updateDefect(idx, { description: e.target.value })} />
                    <DictateButton onText={(t) => updateDefect(idx, { description: d.description ? `${d.description} ${t}` : t })} />
                  </div>
                </div>
                <div>
                  <Label htmlFor={`dm-${idx}`}>Opatření</Label>
                  <Textarea id={`dm-${idx}`} rows={2} value={d.measure} onChange={(e) => updateDefect(idx, { measure: e.target.value })} />
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-0 flex-1 basis-40">
                    <Label htmlFor={`dt-${idx}`}>Termín odstranění</Label>
                    <Input id={`dt-${idx}`} type="date" value={d.deadline ?? ""} onChange={(e) => updateDefect(idx, { deadline: e.target.value || null })} />
                  </div>
                  {canUseAi && (
                    <Button type="button" variant="outline" onClick={() => suggestDefect(idx)} disabled={!!busy}>
                      {busy === `defect-ai-${idx}` ? <Loader2 className="animate-spin" /> : <Sparkles />} Formulovat
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Údaje přístroje */}
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-bold text-primary-900">{eq.texts.dataTitle}</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {eq.fields.map((f) => (
              <FieldInput
                key={f.key}
                field={f}
                idPrefix={`it-${item.id}-`}
                value={item.data[f.key]}
                meta={item.ai_meta[f.key]}
                onChange={(v) => setField(f.key, v)}
                onConfirm={() => onChange((i) => ({ ai_meta: { ...i.ai_meta, [f.key]: { ...i.ai_meta[f.key], confirmed: true } } }))}
              />
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <Label htmlFor={`note-${item.id}`}>Poznámka</Label>
          <div className="flex items-start gap-2">
            <Textarea id={`note-${item.id}`} rows={2} value={item.note ?? ""} onChange={(e) => onChange({ note: e.target.value })} />
            <DictateButton onText={(t) => onChange((i) => ({ note: i.note ? `${i.note} ${t}` : t }))} />
          </div>
        </section>

        <Button type="button" variant="ghost" className="text-danger-700" onClick={onDelete}>
          <Trash2 /> Odebrat z protokolu
        </Button>
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 border-t bg-white p-3">
        <Button className="h-14 w-full text-lg" onClick={onClose}>
          Hotovo
        </Button>
      </div>
    </div>
  );
}
