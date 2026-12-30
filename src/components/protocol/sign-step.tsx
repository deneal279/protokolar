"use client";

import { useState } from "react";
import { Loader2, PenLine, RotateCcw, ShieldCheck, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { removeSignatureAction, saveSignatureAction } from "@/lib/actions/protocols";
import { signProtocolAction } from "@/lib/actions/sign";
import { saveMySignatureAction } from "@/lib/actions/profile";
import { SignaturePad } from "./signature-pad";
import { uploadFile } from "./photo-utils";

export interface SignatureView {
  role: "technician" | "customer";
  name: string | null;
  url: string | null;
}

type Role = SignatureView["role"];

export function SignStep(props: {
  parties: { technician: string; customer: string; customerAbsentAllowed: boolean };
  protocolId: string;
  orgId: string;
  technician: { name: string; certificate: string | null; signaturePath: string | null; signatureUrl: string | null };
  initial: SignatureView[];
  customerAbsent: boolean;
  customerAbsentNote: string | null;
  onAbsentChange: (absent: boolean, note: string | null) => void;
  flush: () => Promise<boolean>;
  onSigned: () => void;
  defaultCustomerName: string;
}) {
  const [sigs, setSigs] = useState<Record<Role, SignatureView | undefined>>({
    technician: props.initial.find((s) => s.role === "technician"),
    customer: props.initial.find((s) => s.role === "customer"),
  });
  const [drafts, setDrafts] = useState<Record<Role, Blob | null>>({ technician: null, customer: null });
  const [customerName, setCustomerName] = useState(props.initial.find((s) => s.role === "customer")?.name ?? "");
  const [rememberMine, setRememberMine] = useState(!props.technician.signaturePath);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  async function storeBlob(role: Role, blob: Blob, name: string | null) {
    const path = `${props.orgId}/signatures/${props.protocolId}-${role}-${Date.now()}.png`;
    await uploadFile(path, blob, "image/png");
    const res = await saveSignatureAction({ protocol_id: props.protocolId, role, name, path });
    if (!res.ok) throw new Error(res.error);
    if (role === "technician" && rememberMine) await saveMySignatureAction(path).catch(() => null);
    setSigs((s) => ({ ...s, [role]: { role, name, url: URL.createObjectURL(blob) } }));
    setDrafts((d) => ({ ...d, [role]: null }));
  }

  async function useSaved() {
    if (!props.technician.signaturePath) return;
    setBusy("saved");
    setError(null);
    try {
      // Kopie uloženého podpisu – protokol si drží vlastní soubor
      const path = `${props.orgId}/signatures/${props.protocolId}-technician-${Date.now()}.png`;
      const supabase = createClient();
      const { error: e } = await supabase.storage.from("files").copy(props.technician.signaturePath, path);
      if (e) throw new Error("Uložený podpis se nepodařilo použít. Podepište se prosím znovu.");
      const res = await saveSignatureAction({ protocol_id: props.protocolId, role: "technician", name: props.technician.name, path });
      if (!res.ok) throw new Error(res.error);
      setSigs((s) => ({ ...s, technician: { role: "technician", name: props.technician.name, url: props.technician.signatureUrl } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Něco se nepovedlo.");
    } finally {
      setBusy(null);
    }
  }

  async function clear(role: Role) {
    const res = await removeSignatureAction(props.protocolId, role).catch(() => ({ ok: false }));
    if (res.ok) setSigs((s) => ({ ...s, [role]: undefined }));
    else setError("Podpis se nepodařilo smazat. Zkontrolujte připojení a zkuste to znovu.");
  }

  async function finish() {
    setBusy("sign");
    setError(null);
    setProblems([]);
    try {
      // Podepsat jde jen to, co je opravdu uložené na serveru
      if (!(await props.flush())) throw new Error("Poslední změny se ještě neuložily. Zkontrolujte připojení a zkuste to znovu. Údaje zůstávají v telefonu.");
      if (!props.customerAbsent && drafts.customer && !customerName.trim()) throw new Error("Doplňte prosím jméno toho, kdo podepisuje.");
      if (drafts.technician) await storeBlob("technician", drafts.technician, props.technician.name);
      if (!props.customerAbsent && drafts.customer) {
        await storeBlob("customer", drafts.customer, customerName.trim());
      }
      const res = await signProtocolAction(props.protocolId);
      if (!res.ok) {
        setError(res.error);
        setProblems(res.problems ?? []);
        return;
      }
      props.onSigned();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Podpis se nepovedl. Zkontrolujte připojení a zkuste to znovu.");
    } finally {
      setBusy(null);
    }
  }

  const techReady = !!sigs.technician || !!drafts.technician;
  const custReady = props.customerAbsent ? !!props.customerAbsentNote?.trim() : !!sigs.customer || !!drafts.customer;

  return (
    <section className="space-y-5">
      <h2 className="text-xl font-extrabold text-primary-900">Podpisy</h2>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="font-bold text-primary-900">{props.parties.technician}: {props.technician.name}</h3>
          {sigs.technician && (
            <Button variant="ghost" size="sm" onClick={() => clear("technician")}><RotateCcw /> Znovu</Button>
          )}
        </div>
        {sigs.technician ? (
          <SignedPreview url={sigs.technician.url} />
        ) : (
          <>
            {props.technician.signaturePath && (
              <Button variant="outline" className="mb-3 w-full" onClick={useSaved} disabled={busy === "saved"}>
                {busy === "saved" ? <Loader2 className="animate-spin" /> : <PenLine />} Použít můj uložený podpis
              </Button>
            )}
            <SignaturePad onChange={(b) => setDrafts((d) => ({ ...d, technician: b }))} />
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-5 accent-accent-600" checked={rememberMine} onChange={(e) => setRememberMine(e.target.checked)} />
              Uložit podpis pro další protokoly
            </label>
          </>
        )}
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="font-bold text-primary-900">{props.parties.customer}</h3>
          {sigs.customer && !props.customerAbsent && (
            <Button variant="ghost" size="sm" onClick={() => clear("customer")}><RotateCcw /> Znovu</Button>
          )}
        </div>
        {props.customerAbsent ? (
          <div>
            <Alert tone="warn" className="mb-3">
              <span className="flex items-center gap-2 font-semibold"><UserX className="size-4" /> {props.parties.customer} u podpisu není.</span>
              Protokol mu pošlete e-mailem; v PDF bude uvedeno proč chybí podpis.
            </Alert>
            <Label htmlFor="absent_note">Důvod (objeví se v protokolu)</Label>
            <Textarea
              id="absent_note"
              rows={2}
              placeholder="Např. Zákazník nebyl přítomen, objekt zpřístupnil správce."
              value={props.customerAbsentNote ?? ""}
              onChange={(e) => props.onAbsentChange(true, e.target.value)}
            />
            <Button variant="link" className="mt-2" onClick={() => props.onAbsentChange(false, null)}>{props.parties.customer} je přítomen(a)</Button>
          </div>
        ) : sigs.customer ? (
          <>
            <p className="mb-2 text-sm text-muted-foreground">{sigs.customer.name}</p>
            <SignedPreview url={sigs.customer.url} />
          </>
        ) : (
          <>
            <Label htmlFor="customer_name">Jméno podepisujícího</Label>
            <Input id="customer_name" className="mb-3" placeholder={props.defaultCustomerName ? `Např. jednatel ${props.defaultCustomerName}` : "Jméno a příjmení"} value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            <SignaturePad onChange={(b) => setDrafts((d) => ({ ...d, customer: b }))} />
            {props.parties.customerAbsentAllowed && (
              <Button variant="link" className="mt-2 h-auto min-h-12 text-left whitespace-normal" onClick={() => props.onAbsentChange(true, `${props.parties.customer} nebyl(a) přítomen(a).`)}>
                {props.parties.customer} není přítomen(a)
              </Button>
            )}
          </>
        )}
      </div>

      {error && (
        <Alert tone="danger">
          <p className="font-semibold">{error}</p>
          {problems.length > 0 && <ul className="mt-1 list-disc pl-5">{problems.map((p, i) => <li key={i}>{p}</li>)}</ul>}
        </Alert>
      )}

      <div className="rounded-2xl bg-primary-50 p-4 text-sm text-primary-900">
        <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-4" /> Po podepsání už protokol nejde změnit.</p>
        Případnou chybu opravíte novou verzí protokolu, původní zůstane v archivu.
      </div>

      <Button size="lg" className="h-16 w-full text-lg" onClick={finish} disabled={!techReady || !custReady || busy === "sign"}>
        {busy === "sign" ? <><Loader2 className="animate-spin" /> Podepisuji a vytvářím PDF…</> : "Podepsat a uzavřít protokol"}
      </Button>
    </section>
  );
}

function SignedPreview({ url }: { url: string | null }) {
  return (
    <div className="grid h-40 place-items-center rounded-xl border-2 border-ok-600/40 bg-ok-50">
      {url ? <img src={url} alt="Podpis" className="max-h-36 object-contain" /> : <p className="font-semibold text-ok-700">Podepsáno</p>}
    </div>
  );
}
