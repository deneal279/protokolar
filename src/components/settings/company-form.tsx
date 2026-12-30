"use client";

import { useActionState, useRef, useState } from "react";
import { ImageUp, Loader2, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/auth/submit-button";
import { setLogoPathAction, updateCompanyAction } from "@/lib/actions/org";
import { uploadFile } from "@/components/protocol/photo-utils";

type Company = { name: string; ico: string; dic: string; street: string; city: string; zip: string; phone: string; email: string; web: string };

export function CompanyForm({ initial, disabled }: { initial: Company; disabled: boolean }) {
  const [state, action] = useActionState(updateCompanyAction, undefined);
  const [v, setV] = useState(initial);
  const [ares, setAres] = useState<{ loading?: boolean; msg?: string; ok?: boolean }>({});
  const set = (k: keyof Company) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: e.target.value }));

  async function lookup() {
    setAres({ loading: true });
    try {
      const res = await fetch(`/api/ares?ico=${encodeURIComponent(v.ico)}`);
      const j = await res.json();
      if (!res.ok) return setAres({ msg: j.error });
      setV((s) => ({ ...s, name: j.name || s.name, dic: j.dic ?? s.dic, street: j.street ?? s.street, city: j.city ?? s.city, zip: j.zip ?? s.zip }));
      setAres({ ok: true, msg: "Údaje doplněny z ARES. Zkontrolujte je a uložte." });
    } catch {
      setAres({ msg: "ARES teď nejde načíst. Vyplňte prosím údaje ručně." });
    }
  }

  return (
    <form action={action} className="space-y-4">
      <fieldset disabled={disabled} className="space-y-4">
        <Field label="IČO" htmlFor="ico" hint="Zadejte IČO a klikněte na Načíst – údaje doplníme z ARES.">
          <div className="flex gap-2">
            <Input id="ico" name="ico" inputMode="numeric" maxLength={8} value={v.ico} onChange={set("ico")} />
            <Button type="button" variant="outline" onClick={lookup} disabled={ares.loading || !v.ico.trim()}>
              {ares.loading ? <Loader2 className="animate-spin" /> : <Search />} Načíst
            </Button>
          </div>
        </Field>
        {ares.msg && <Alert tone={ares.ok ? "ok" : "warn"}>{ares.msg}</Alert>}
        <Field label="Název firmy / jméno" htmlFor="name">
          <Input id="name" name="name" required value={v.name} onChange={set("name")} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="DIČ" htmlFor="dic"><Input id="dic" name="dic" value={v.dic} onChange={set("dic")} /></Field>
          <Field label="Web" htmlFor="web"><Input id="web" name="web" value={v.web} onChange={set("web")} placeholder="www.firma.cz" /></Field>
        </div>
        <Field label="Ulice a číslo" htmlFor="street"><Input id="street" name="street" value={v.street} onChange={set("street")} /></Field>
        <div className="grid grid-cols-[2fr_1fr] gap-4">
          <Field label="Obec" htmlFor="city"><Input id="city" name="city" value={v.city} onChange={set("city")} /></Field>
          <Field label="PSČ" htmlFor="zip"><Input id="zip" name="zip" inputMode="numeric" value={v.zip} onChange={set("zip")} /></Field>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Telefon" htmlFor="phone" hint="Uvádí se v protokolu a v připomínkách zákazníkům.">
            <Input id="phone" name="phone" type="tel" value={v.phone} onChange={set("phone")} />
          </Field>
          <Field label="E-mail firmy" htmlFor="email" hint="Na tento e-mail odpovídají zákazníci.">
            <Input id="email" name="email" type="email" value={v.email} onChange={set("email")} />
          </Field>
        </div>
        {state?.error && <Alert tone="danger">{state.error}</Alert>}
        {state?.ok && <Alert tone="ok">Uloženo. Nové údaje se objeví na dalších protokolech.</Alert>}
        {!disabled && <SubmitButton>Uložit</SubmitButton>}
      </fieldset>
    </form>
  );
}

/** Logo firmy do hlavičky protokolu (PNG nebo JPG). */
export function LogoUpload({ orgId, url, disabled }: { orgId: string; url: string | null; disabled: boolean }) {
  const [current, setCurrent] = useState(url);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!["image/png", "image/jpeg"].includes(file.type)) return setError("Nahrajte prosím logo jako PNG nebo JPG.");
    if (file.size > 2 * 1024 * 1024) return setError("Logo je moc velké (max. 2 MB).");
    setBusy(true);
    try {
      const ext = file.type === "image/png" ? "png" : "jpg";
      const path = `${orgId}/logo/logo-${crypto.randomUUID()}.${ext}`;
      await uploadFile(path, file, file.type);
      const r = await setLogoPathAction(path);
      if (!r.ok) throw new Error();
      setCurrent(URL.createObjectURL(file));
    } catch {
      setError("Logo se nepodařilo nahrát. Zkuste to prosím znovu.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex h-28 items-center justify-center rounded-xl border-2 border-dashed bg-muted p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {current ? <img src={current} alt="Logo firmy" className="max-h-full max-w-full object-contain" /> : <span className="text-sm text-muted-foreground">Zatím bez loga</span>}
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      {!disabled && (
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <Button type="button" variant="outline" onClick={() => input.current?.click()} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <ImageUp />} {current ? "Změnit logo" : "Nahrát logo"}
          </Button>
          {current && (
            <Button type="button" variant="ghost" disabled={busy} onClick={async () => { await setLogoPathAction(null); setCurrent(null); }}>
              <Trash2 /> Odebrat
            </Button>
          )}
        </div>
      )}
      <p className="text-xs text-muted-foreground">PNG nebo JPG do 2 MB. Nejlépe na šířku a s průhledným nebo bílým pozadím.</p>
    </div>
  );
}
