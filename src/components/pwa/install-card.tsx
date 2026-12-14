"use client";

import { useEffect, useState } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP } from "@/config/app";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const HIDE_KEY = "pwa-install-hidden";

/** Nabídka „Přidat na plochu“: Android/Chrome tlačítkem, iPhone návodem. */
export function InstallCard() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone || localStorage.getItem(HIDE_KEY)) return;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
      setShow(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const installed = () => setShow(false);
    window.addEventListener("appinstalled", installed);
    let t: ReturnType<typeof setTimeout> | undefined;
    if (isIos) t = setTimeout(() => { setIos(true); setShow(true); }, 0);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", installed);
      if (t) clearTimeout(t);
    };
  }, []);

  if (!show) return null;
  const hide = () => {
    localStorage.setItem(HIDE_KEY, "1");
    setShow(false);
  };

  return (
    <div className="relative rounded-2xl border-2 border-accent-600/30 bg-white p-4 shadow-sm">
      <button onClick={hide} className="absolute top-2 right-2 rounded-lg p-2 text-muted-foreground hover:bg-muted" aria-label="Skrýt">
        <X className="size-4" />
      </button>
      <p className="pr-8 font-bold text-primary-900">Mějte {APP.name} na ploše telefonu</p>
      {ios ? (
        <p className="mt-1 text-sm text-muted-foreground">
          V Safari klepněte dole na <Share className="inline size-4 align-text-bottom" /> <b>Sdílet</b> a pak na{" "}
          <SquarePlus className="inline size-4 align-text-bottom" /> <b>Přidat na plochu</b>. Aplikace se pak otevře jako běžná appka.
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted-foreground">Otevře se jedním klepnutím, na celou obrazovku, bez adresního řádku.</p>
          <Button
            size="sm"
            className="mt-3"
            onClick={async () => {
              await evt?.prompt();
              const choice = await evt?.userChoice;
              if (choice?.outcome === "accepted") setShow(false);
            }}
          >
            <Download /> Přidat na plochu
          </Button>
        </>
      )}
    </div>
  );
}
