"use client";

import { useState } from "react";
import { Loader2, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { sendProtocolAction } from "@/lib/actions/sign";

export function SendForm(props: { id: string; to: string; subject: string; body: string; sentTo: string | null }) {
  const [to, setTo] = useState(props.to);
  const [subject, setSubject] = useState(props.subject);
  const [body, setBody] = useState(props.body);
  const [copyToMe, setCopyToMe] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function send() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await sendProtocolAction({ id: props.id, to, subject, body, copyToMe });
      setMsg(res.ok ? { ok: true, text: res.message ?? "Odesláno." } : { ok: false, text: res.error });
    } catch {
      setMsg({ ok: false, text: "Odeslání se nepovedlo. Zkontrolujte připojení a zkuste to znovu." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {props.sentTo && !msg && <Alert tone="ok">Už odesláno na {props.sentTo}. Můžete poslat znovu.</Alert>}
      <div>
        <Label htmlFor="to">Komu (e-mail zákazníka)</Label>
        <Input id="to" type="text" inputMode="email" autoComplete="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="zakaznik@firma.cz" />
        <p className="mt-1 text-sm text-muted-foreground">Více adres oddělte čárkou.</p>
      </div>
      <div>
        <Label htmlFor="subject">Předmět</Label>
        <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="body">Text e-mailu</Label>
        <Textarea id="body" rows={7} value={body} onChange={(e) => setBody(e.target.value)} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-5 accent-accent-600" checked={copyToMe} onChange={(e) => setCopyToMe(e.target.checked)} />
        Poslat kopii i mně
      </label>
      {msg && <Alert tone={msg.ok ? "ok" : "danger"}>{msg.text}</Alert>}
      <Button size="lg" className="w-full" onClick={send} disabled={busy || !to.trim()}>
        {busy ? <Loader2 className="animate-spin" /> : msg?.ok ? <Mail /> : <Send />} {busy ? "Odesílám…" : "Odeslat protokol e-mailem"}
      </Button>
      <p className="text-sm text-muted-foreground">PDF půjde jako příloha. Odpověď zákazníka přijde přímo vám.</p>
    </div>
  );
}
