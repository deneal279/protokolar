import "server-only";
import { Resend } from "resend";
import { APP } from "@/config/app";

export class EmailError extends Error {}

/** Odešle e-mail přes Resend. Bez klíče vyhodí srozumitelnou chybu. */
export async function sendEmail(opts: {
  to: string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string | null;
  fromName?: string | null;
  attachments?: { filename: string; content: Buffer | string; contentType?: string }[];
  headers?: Record<string, string>;
}) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new EmailError("Odesílání e-mailů zatím není zapnuté (chybí klíč RESEND_API_KEY). PDF si můžete stáhnout a poslat ručně.");
  const fromEnv = process.env.EMAIL_FROM || `${APP.name} <onboarding@resend.dev>`;
  // Jméno odesílatele = firma technika „přes“ aplikaci, adresa = naše ověřená doména.
  const address = fromEnv.match(/<(.+)>/)?.[1] ?? fromEnv;
  const from = opts.fromName ? `${opts.fromName.replace(/[<>"]/g, "")} přes ${APP.name} <${address}>` : fromEnv;
  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from,
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    html: opts.html,
    replyTo: opts.replyTo ?? undefined,
    attachments: opts.attachments,
    headers: opts.headers,
  });
  if (error) {
    const msg = (error.message ?? "").toLowerCase();
    if (msg.includes("testing emails") || msg.includes("verify a domain"))
      throw new EmailError("Bez ověřené domény lze zatím posílat jen na váš vlastní e-mail (účet Resend). Doménu nastavíme později.");
    throw new EmailError("E-mail se nepodařilo odeslat. Zkuste to prosím znovu.");
  }
}

/** Jednoduché HTML z textu (zachová odstavce). */
export function textToHtml(text: string, footerHtml = "") {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    // odkazy udělat klikací ve všech poštovních programech (bez tečky či čárky za adresou)
    .replace(/https?:\/\/[^\s<]*[^\s<.,;:!?)]/g, (u) => `<a href="${u.replace(/"/g, "%22")}" style="color:#1d4ed8">${u}</a>`);
  return `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#0f172a">${esc
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
    .join("")}<p style="color:#556070;font-size:12px;margin-top:24px">Odesláno z aplikace ${APP.name}.${footerHtml}</p></div>`;
}

export { fillTemplate } from "./fill";
