"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Prohlížeč nabídne instalaci jen jednou a brzy – často dřív, než se stránka stihne „oživit“.
 * Proto událost zachytí malý skript hned na začátku stránky (install-script.tsx) a komponenty si ji vyzvednou později.
 */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
declare global {
  interface Window {
    __installEvent?: InstallEvent | null;
  }
}

export type Device = "installed" | "ios" | "android" | "inapp" | "desktop";

function detect(): Device {
  const nav = navigator as Navigator & { standalone?: boolean };
  if (matchMedia("(display-mode: standalone)").matches || nav.standalone) return "installed";
  const ua = navigator.userAgent;
  // Prohlížeč uvnitř Facebooku, Instagramu apod. instalaci neumí
  if (/FBAN|FBAV|Instagram|Messenger|; wv\)/i.test(ua)) return "inapp";
  // Novější iPad se hlásí jako Mac, pozná se podle dotykového displeje
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/android/i.test(ua)) return "android";
  return "desktop";
}

function subscribe(cb: () => void) {
  window.addEventListener("installchange", cb);
  return () => window.removeEventListener("installchange", cb);
}

export function useInstall() {
  const device = useSyncExternalStore<Device | null>(subscribe, detect, () => null);
  const canPrompt = useSyncExternalStore(subscribe, () => Boolean(window.__installEvent), () => false);
  const install = useCallback(async () => {
    const e = window.__installEvent;
    if (!e) return false;
    await e.prompt();
    const { outcome } = await e.userChoice;
    // Událost jde použít jen jednou
    window.__installEvent = null;
    window.dispatchEvent(new Event("installchange"));
    return outcome === "accepted";
  }, []);
  return { device, canPrompt, install };
}
