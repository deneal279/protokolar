"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Download, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { APP } from "@/config/app";
import { useInstall } from "./use-install";

const HIDE_KEY = "pwa-install-hidden";
const subscribe = (cb: () => void) => {
  window.addEventListener("installchange", cb);
  return () => window.removeEventListener("installchange", cb);
};

/** Nabídka na přehledu: Android tlačítkem, iPhone odkazem na návod. Jde skrýt, návod zůstává v Nastavení. */
export function InstallCard() {
  const { device, canPrompt, install } = useInstall();
  const hidden = useSyncExternalStore(subscribe, () => Boolean(localStorage.getItem(HIDE_KEY)), () => true);
  if (hidden || !device || device === "installed" || (device === "desktop" && !canPrompt)) return null;

  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-white p-4">
      <div className="min-w-0 flex-1">
        <p className="font-bold text-primary-900">Mějte {APP.name} na ploše</p>
        <p className="text-sm text-muted-foreground">Otevře se jedním klepnutím, bez obchodu s aplikacemi.</p>
      </div>
      {canPrompt ? (
        <Button size="sm" variant="primary" onClick={() => void install()}>
          <Download aria-hidden /> Přidat
        </Button>
      ) : (
        <Link href="/app/nastaveni/telefon" className={buttonVariants({ size: "sm", variant: "primary" })}>Jak na to</Link>
      )}
      <button
        type="button"
        onClick={() => {
          localStorage.setItem(HIDE_KEY, "1");
          window.dispatchEvent(new Event("installchange"));
        }}
        className="-mr-2 grid size-12 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted"
        aria-label="Skrýt"
      >
        <X className="size-5" />
      </button>
    </div>
  );
}
