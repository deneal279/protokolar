import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

function secret() {
  const s = process.env.REMINDER_SECRET || process.env.CRON_SECRET;
  if (!s) throw new Error("Chybí REMINDER_SECRET (nebo CRON_SECRET).");
  return s;
}

/** Podpis odkazu pro odhlášení připomínek (nedá se uhodnout pro cizího klienta). */
export function unsubscribeToken(clientId: string) {
  return createHmac("sha256", secret()).update(`unsub:${clientId}`).digest("base64url").slice(0, 32);
}

export function verifyUnsubscribeToken(clientId: string, token: string) {
  try {
    const a = Buffer.from(unsubscribeToken(clientId));
    const b = Buffer.from(token);
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
