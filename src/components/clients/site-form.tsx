"use client";

import { useActionState } from "react";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/card";
import { SubmitButton } from "@/components/auth/submit-button";
import { createSiteAction, updateSiteAction } from "@/lib/actions/clients";

export function SiteForm({
  clientId,
  initial,
}: {
  clientId: string;
  initial?: { id: string; name: string; street: string | null; city: string | null; zip: string | null; note: string | null };
}) {
  const [state, action] = useActionState(initial ? updateSiteAction : createSiteAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="client_id" value={clientId} />
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Název objektu" htmlFor="name" hint="Např. Provozovna Brno, Rodinný dům, Byt 2+1">
        <Input id="name" name="name" required defaultValue={initial?.name} />
      </Field>
      <Field label="Ulice a číslo" htmlFor="street">
        <Input id="street" name="street" defaultValue={initial?.street ?? ""} />
      </Field>
      <div className="grid grid-cols-[1fr_8rem] gap-4">
        <Field label="Obec" htmlFor="city">
          <Input id="city" name="city" defaultValue={initial?.city ?? ""} />
        </Field>
        <Field label="PSČ" htmlFor="zip">
          <Input id="zip" name="zip" inputMode="numeric" defaultValue={initial?.zip ?? ""} />
        </Field>
      </div>
      <Field label="Poznámka" htmlFor="note">
        <Textarea id="note" name="note" rows={2} defaultValue={initial?.note ?? ""} />
      </Field>
      {state?.error && <Alert tone="danger">{state.error}</Alert>}
      <SubmitButton pendingText="Ukládám…">{initial ? "Uložit změny" : "Přidat objekt"}</SubmitButton>
    </form>
  );
}
