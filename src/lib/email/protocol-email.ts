import { getTemplate } from "@/templates";
import { fillTemplate } from "./fill";
import { formatDate } from "@/lib/utils";
import type { Protocol } from "@/lib/protocol/types";

/** Výchozí předmět a text e-mailu (šablona oboru, případně vlastní text firmy). */
export function defaultEmailText(protocol: Protocol, orgEmailSettings: Record<string, string> | null, names: { technik: string; firma: string; objekt: string }) {
  const tpl = getTemplate(protocol.template)!;
  const subject = orgEmailSettings?.[`${protocol.template}.subject`] || tpl.email.subject;
  const body = orgEmailSettings?.[`${protocol.template}.body`] || orgEmailSettings?.body || tpl.email.body;
  const vars = {
    datum: formatDate(protocol.inspection_date),
    pristi_kontrola: protocol.next_due_date ? formatDate(protocol.next_due_date) : "–",
    cislo: protocol.number,
    ...names,
  };
  return { subject: fillTemplate(subject, vars), body: fillTemplate(body, vars) };
}
