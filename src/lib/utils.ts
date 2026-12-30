import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const dateFmt = new Intl.DateTimeFormat("cs-CZ", { day: "numeric", month: "numeric", year: "numeric", timeZone: "Europe/Prague" });
export function formatDate(d: string | Date | null | undefined) {
  if (!d) return "";
  return dateFmt.format(typeof d === "string" ? new Date(d) : d);
}

export function daysUntil(d: string | Date) {
  const target = typeof d === "string" ? new Date(d) : d;
  return Math.ceil((target.getTime() - Date.now()) / 86_400_000);
}
