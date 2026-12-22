"use client";

import { useState } from "react";
import { Check, Download, Ellipsis, EllipsisVertical, Share, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP } from "@/config/app";
import { cn } from "@/lib/utils";
import { useInstall } from "./use-install";

const Ico = ({ as: I }: { as: typeof Share }) => <I className="mx-0.5 inline size-5 align-text-bottom text-primary-700" aria-hidden />;

const STEPS = {
  ios: [
    <>Otevřete tuto stránku v <b>Safari</b>.</>,
    <>Klepněte na <Ico as={Share} /> <b>Sdílet</b>. Když ho nevidíte, je pod <Ico as={Ellipsis} />.</>,
    <>Vyberte <Ico as={SquarePlus} /> <b>Přidat na plochu</b> a potvrďte <b>Přidat</b>.</>,
    <>Otevřete aplikaci z plochy a jednou se přihlaste. Telefon si vás pak pamatuje.</>,
  ],
  android: [
    <>Otevřete tuto stránku v <b>Chromu</b>.</>,
    <>Klepněte vpravo nahoře na <Ico as={EllipsisVertical} />.</>,
    <>Vyberte <b>Přidat na plochu</b> nebo <b>Instalovat aplikaci</b> a potvrďte.</>,
    <>Otevřete aplikaci z plochy jako kteroukoli jinou.</>,
  ],
};

/** Návod k instalaci: sám pozná telefon, na Androidu nabídne přímo tlačítko. */
export function InstallGuide() {
  const { device, canPrompt, install } = useInstall();
  const [picked, setPicked] = useState<"ios" | "android" | null>(null);
  const tab = picked ?? (device === "android" ? "android" : "ios");

  if (device === "installed")
    return (
      <p className="flex items-center gap-3 rounded-2xl border bg-white p-5 font-semibold text-ok-700">
        <Check className="size-6 shrink-0" aria-hidden /> Hotovo, {APP.name} už máte otevřený z plochy.
      </p>
    );

  return (
    <div className="rounded-2xl border bg-white p-5 text-foreground sm:p-6">
      {device === "inapp" && (
        <p className="mb-4 rounded-xl bg-warn-50 p-3 text-sm text-warn-700">
          Jste v prohlížeči uvnitř jiné aplikace, odtud instalace nejde. Otevřete stránku v Safari nebo v Chromu.
        </p>
      )}
      {canPrompt && (
        <div className="mb-5 border-b pb-5">
          <Button size="lg" className="w-full" onClick={() => void install()}>
            <Download aria-hidden /> Přidat do zařízení
          </Button>
          <p className="mt-2 text-sm text-muted-foreground">Trvá to pár vteřin. Když tlačítko nezareaguje, použijte postup níže.</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1" role="group" aria-label="Typ telefonu">
        {(["ios", "android"] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            onClick={() => setPicked(t)}
            className={cn("h-12 rounded-lg font-semibold text-muted-foreground", tab === t && "bg-white text-primary-900 ring-1 ring-border")}
          >
            {t === "ios" ? "iPhone a iPad" : "Android"}
          </button>
        ))}
      </div>
      <ol className="mt-2">
        {STEPS[tab].map((s, i) => (
          <li key={i} className="flex gap-4 border-b py-4 last:border-0 last:pb-0">
            <span className="w-5 shrink-0 text-right font-bold text-accent-600">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
