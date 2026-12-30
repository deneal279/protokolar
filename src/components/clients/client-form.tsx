"use client";

import { useActionState, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/auth/submit-button";
import { createClientAction, updateClientAction } from "@/lib/actions/clients";

export interface ClientValues {
  id?: string;
  kind?: "company" | "person";
  name?: string | null;
  ico?: string | null;
  dic?: string | null;
  contact_person?: string | null;
  email?: string | null;
  phone?: string | null;
  street?: string | null;
  city?: string | null;
  zip?: string | null;
  note?: string | null;
  reminders_opt_out?: boolean;
}

/** Formulář klienta s doplněním z ARES. U nového klienta i první objekt. */
export function ClientForm({
  initial,
  next,
  template,
}: {
  initial?: ClientValues;
  next?: "protocol";
  template?: string;
}) {
  const isEdit = Boolean(initial?.id);
  const [state, action] = useActionState(isEdit ? updateClientAction : createClientAction, undefined);
  const [v, setV] = useState<ClientValues>({ kind: "company", ...initial });
  const [ares, setAres] = useState<{ loading?: boolean; msg?: string; ok?: boolean }>({});
  const [siteSame, setSiteSame] = useState(true);

  const set = (k: keyof ClientValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setV((s) => ({ ...s, [k]: e.target.value }));

  async function lookupAres() {
    setAres({ loading: true });
    try {
      const res = await fetch(`/api/ares?ico=${encodeURIComponent(v.ico ?? "")}`);
      const j = await res.json();
      if (!res.ok) return setAres({ msg: j.error });
      setV((s) => ({ ...s, name: j.name, dic: j.dic, street: j.street, city: j.city, zip: j.zip, ico: j.ico }));
      setAres({ ok: true, msg: "Údaje doplněny z ARES." });
    } catch {
      setAres({ msg: "ARES teď nejde načíst. Vyplňte prosím údaje ručně." });
    }
  }

  return (
    <form action={action} className="space-y-5">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      {next && <input type="hidden" name="next" value={next} />}
      {template && <input type="hidden" name="template" value={template} />}

      <div className="grid grid-cols-2 rounded-xl bg-muted p-1 text-sm font-semibold" role="radiogroup" aria-label="Typ klienta">
        {(["company", "person"] as const).map((k) => (
          <label key={k} className={`flex h-11 cursor-pointer items-center justify-center rounded-lg ${v.kind === k ? "bg-white text-primary-900 shadow-sm" : "text-muted-foreground"}`}>
            <input type="radio" name="kind" value={k} checked={v.kind === k} onChange={() => setV((s) => ({ ...s, kind: k }))} className="sr-only" />
            {k === "company" ? "Firma / OSVČ" : "Soukromá osoba"}
          </label>
        ))}
      </div>

      {v.kind === "company" && (
        <div>
          <Field label="IČO" htmlFor="ico" hint="Zadejte IČO a klikněte na Načíst – název a adresu doplníme z ARES.">
            <div className="flex gap-2">
              <Input id="ico" name="ico" inputMode="numeric" value={v.ico ?? ""} onChange={set("ico")} maxLength={10} />
              <Button type="button" variant="outline" onClick={lookupAres} disabled={ares.loading || !(v.ico ?? "").trim()}>
                {ares.loading ? <Loader2 className="animate-spin" /> : <Search />} Načíst
              </Button>
            </div>
          </Field>
          {ares.msg && <Alert tone={ares.ok ? "ok" : "warn"} className="mt-2">{ares.msg}</Alert>}
        </div>
      )}

      <Field label={v.kind === "company" ? "Název firmy" : "Jméno a příjmení"} htmlFor="name">
        <Input id="name" name="name" required value={v.name ?? ""} onChange={set("name")} />
      </Field>
      {v.kind === "company" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="DIČ" htmlFor="dic">
            <Input id="dic" name="dic" value={v.dic ?? ""} onChange={set("dic")} />
          </Field>
          <Field label="Kontaktní osoba" htmlFor="contact_person">
            <Input id="contact_person" name="contact_person" value={v.contact_person ?? ""} onChange={set("contact_person")} />
          </Field>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="E-mail" htmlFor="email" hint="Sem pošleme hotový protokol.">
          <Input id="email" name="email" type="email" inputMode="email" value={v.email ?? ""} onChange={set("email")} />
        </Field>
        <Field label="Telefon" htmlFor="phone">
          <Input id="phone" name="phone" type="tel" inputMode="tel" value={v.phone ?? ""} onChange={set("phone")} />
        </Field>
      </div>
      <fieldset className="space-y-4">
        <legend className="mb-2 font-bold text-primary-900">{v.kind === "company" ? "Sídlo" : "Adresa"}</legend>
        <Field label="Ulice a číslo" htmlFor="street">
          <Input id="street" name="street" autoComplete="street-address" value={v.street ?? ""} onChange={set("street")} />
        </Field>
        <div className="grid grid-cols-[1fr_8rem] gap-4">
          <Field label="Obec" htmlFor="city">
            <Input id="city" name="city" value={v.city ?? ""} onChange={set("city")} />
          </Field>
          <Field label="PSČ" htmlFor="zip">
            <Input id="zip" name="zip" inputMode="numeric" value={v.zip ?? ""} onChange={set("zip")} />
          </Field>
        </div>
      </fieldset>

      {!isEdit && (
        <fieldset className="space-y-4 rounded-2xl border-2 border-dashed p-4">
          <legend className="px-1 font-bold text-primary-900">Kontrolovaný objekt</legend>
          <label className="flex items-center gap-3 font-medium">
            <input type="checkbox" name="site_same" checked={siteSame} onChange={(e) => setSiteSame(e.target.checked)} className="size-5 accent-primary-800" />
            Objekt je na stejné adrese
          </label>
          {!siteSame && (
            <>
              <Field label="Název objektu" htmlFor="site_name" hint="Např. Provozovna Brno, Bytový dům Lipová 12">
                <Input id="site_name" name="site_name" />
              </Field>
              <Field label="Ulice a číslo" htmlFor="site_street">
                <Input id="site_street" name="site_street" />
              </Field>
              <div className="grid grid-cols-[1fr_8rem] gap-4">
                <Field label="Obec" htmlFor="site_city">
                  <Input id="site_city" name="site_city" />
                </Field>
                <Field label="PSČ" htmlFor="site_zip">
                  <Input id="site_zip" name="site_zip" inputMode="numeric" />
                </Field>
              </div>
            </>
          )}
        </fieldset>
      )}

      <Field label="Poznámka" htmlFor="note">
        <Textarea id="note" name="note" rows={2} value={v.note ?? ""} onChange={set("note")} />
      </Field>

      {isEdit && (
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" name="reminders_opt_out" defaultChecked={!!initial?.reminders_opt_out} className="size-5 accent-primary-800" />
          Neposílat tomuto klientovi připomínky dalších kontrol
        </label>
      )}

      {state?.error && <Alert tone="danger">{state.error}</Alert>}
      <SubmitButton size="lg" className="w-full sm:w-auto" pendingText="Ukládám…">
        {isEdit ? "Uložit změny" : next === "protocol" ? "Uložit a pokračovat" : "Uložit klienta"}
      </SubmitButton>
    </form>
  );
}
