"use client";

import { useActionState, useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/auth/submit-button";
import { setMySignaturePathAction, updateProfileAction } from "@/lib/actions/profile";
import { SignaturePad } from "@/components/protocol/signature-pad";
import { uploadFile } from "@/components/protocol/photo-utils";

export function ProfileForm({
  initial,
  certs,
}: {
  initial: { full_name: string; phone: string; certificate_number: string };
  certs: { slug: string; name: string; label: string; value: string }[];
}) {
  const [state, action] = useActionState(updateProfileAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <Field label="Jméno a příjmení" htmlFor="full_name">
        <Input id="full_name" name="full_name" required defaultValue={initial.full_name} autoComplete="name" />
      </Field>
      <Field label="Telefon" htmlFor="phone">
        <Input id="phone" name="phone" type="tel" defaultValue={initial.phone} autoComplete="tel" />
      </Field>
      {certs.map((c) => (
        <Field key={c.slug} label={`${c.name}: ${c.label}`} htmlFor={`cert-${c.slug}`} hint="Vytiskne se v protokolu tohoto oboru.">
          <Input id={`cert-${c.slug}`} name={`cert:${c.slug}`} defaultValue={c.value} />
        </Field>
      ))}
      <Field label="Jiné osvědčení (obecné)" htmlFor="certificate_number" hint="Použije se u oborů, kde výše nic nevyplníte.">
        <Input id="certificate_number" name="certificate_number" defaultValue={initial.certificate_number} />
      </Field>
      {state?.error && <Alert tone="danger">{state.error}</Alert>}
      {state?.ok && <Alert tone="ok">Uloženo.</Alert>}
      <SubmitButton>Uložit</SubmitButton>
    </form>
  );
}

export function MySignature({ orgId, url }: { orgId: string; url: string | null }) {
  const [current, setCurrent] = useState(url);
  const [editing, setEditing] = useState(!url);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!blob) return;
    setBusy(true);
    setError(null);
    try {
      const path = `${orgId}/signatures/profil-${crypto.randomUUID()}.png`;
      await uploadFile(path, blob, "image/png");
      await setMySignaturePathAction(path);
      setCurrent(URL.createObjectURL(blob));
      setEditing(false);
    } catch {
      setError("Podpis se nepodařilo uložit. Zkuste to prosím znovu.");
    } finally {
      setBusy(false);
    }
  }

  if (!editing && current)
    return (
      <div>
        <div className="grid h-40 place-items-center rounded-xl border-2 bg-white">
          <img src={current} alt="Uložený podpis" className="max-h-36 object-contain" />
        </div>
        <Button variant="outline" className="mt-3" onClick={() => setEditing(true)}><RotateCcw /> Podepsat znovu</Button>
      </div>
    );

  return (
    <div>
      <SignaturePad onChange={setBlob} />
      {error && <Alert tone="danger" className="mt-3">{error}</Alert>}
      <Button className="mt-3" onClick={save} disabled={!blob || busy}>
        {busy && <Loader2 className="animate-spin" />} Uložit podpis
      </Button>
    </div>
  );
}
