"use client";

import { Check, Sparkles } from "lucide-react";
import type { FieldDef } from "@/templates/types";
import type { FieldMeta } from "@/lib/protocol/types";
import { Input, Label, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { DictateButton } from "./dictation";

/**
 * Pole formuláře. Žluté = AI si není jistá / údaj chybí → technik musí potvrdit.
 * Šedá poznámka = z čeho AI vycházela.
 */
export function FieldInput({
  field,
  value,
  meta,
  onChange,
  onConfirm,
  idPrefix = "",
  disabled,
}: {
  field: FieldDef;
  value: unknown;
  meta?: FieldMeta;
  onChange: (v: unknown) => void;
  onConfirm?: () => void;
  idPrefix?: string;
  disabled?: boolean;
}) {
  const id = `${idPrefix}${field.key}`;
  const needsConfirm = meta && meta.confidence === "low" && !meta.confirmed;
  const fromAi = Boolean(meta);
  const str = value === null || value === undefined ? "" : String(value);
  const base = cn(needsConfirm && "border-warn-300 bg-warn-50", fromAi && !needsConfirm && "border-ok-600/40");

  let control: React.ReactNode;
  switch (field.type) {
    case "textarea":
      control = (
        <div className="flex items-start gap-2">
          <Textarea id={id} value={str} rows={3} disabled={disabled} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} className={base} />
          {!disabled && <DictateButton onText={(t) => onChange(str ? `${str} ${t}` : t)} />}
        </div>
      );
      break;
    case "select":
      control = (
        <select
          id={id}
          value={str}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value || null)}
          className={cn("h-12 w-full rounded-xl border-2 border-border bg-white px-3 text-base focus:border-primary-600 focus:outline-none", base)}
        >
          <option value="">– vyberte –</option>
          {field.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    case "checkbox":
      control = (
        <label className="flex h-12 items-center gap-3">
          <input id={id} type="checkbox" checked={Boolean(value)} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="size-6 accent-primary-800" />
          {field.label}
        </label>
      );
      break;
    default:
      control = (
        <div className="relative">
          <Input
            id={id}
            type={field.type === "date" ? "date" : "text"}
            inputMode={field.type === "number" ? "decimal" : undefined}
            value={str}
            disabled={disabled}
            placeholder={field.placeholder}
            onChange={(e) => {
              const v = e.target.value;
              onChange(field.type === "number" ? (v === "" ? null : Number(v.replace(",", ".")) || v) : v);
            }}
            className={cn(base, field.unit && "pr-12")}
          />
          {field.unit && <span className="absolute top-1/2 right-4 -translate-y-1/2 text-muted-foreground">{field.unit}</span>}
        </div>
      );
  }

  return (
    <div className={field.half ? "" : "sm:col-span-2"}>
      {field.type !== "checkbox" && (
        <Label htmlFor={id}>
          {field.label}
          {field.required && <span className="text-danger-600"> *</span>}
        </Label>
      )}
      {control}
      {(meta || field.help) && (
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {meta && (
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Sparkles className="size-3.5" />
              {meta.source ? `AI: ${meta.source}` : "Návrh AI"}
            </span>
          )}
          {needsConfirm && onConfirm && !disabled && (
            <button
              type="button"
              onClick={onConfirm}
              className="inline-flex h-9 items-center gap-1 rounded-lg bg-warn-100 px-3 font-semibold text-warn-700"
            >
              <Check className="size-4" /> {str ? "Údaj je správně" : "Ponechat prázdné"}
            </button>
          )}
          {field.help && !meta && <span className="text-muted-foreground">{field.help}</span>}
        </div>
      )}
    </div>
  );
}
