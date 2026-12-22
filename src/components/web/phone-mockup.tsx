import { Camera, Check, PenLine, Send, Sparkles } from "lucide-react";

/** Ilustrace aplikace v telefonu (čisté HTML, bez obrázků). */
export function PhoneMockup() {
  const rows = [
    ["PG 6 – chodba 1. NP", "ok"],
    ["PG 6 – kuchyně", "ok"],
    ["CO2 5 – rozvodna", "bad"],
    ["PG 6 – sklad", "ok"],
  ] as const;
  return (
    <div className="relative w-[280px] rounded-[2.5rem] border-[8px] border-[#05101f] bg-white text-foreground ring-1 ring-white/25" aria-hidden>
      <div className="mx-auto mt-2 h-1.5 w-16 rounded-full bg-primary-100" />
      <div className="space-y-3 p-4 text-left">
        <p className="text-xs font-semibold text-muted-foreground">Pekárna U Mlýna · 14 přístrojů</p>
        <p className="text-base font-extrabold text-primary-900">Kontrola hasicích přístrojů</p>
        <div className="flex items-center gap-2 rounded-xl bg-primary-50 p-2.5 text-xs text-primary-800">
          <Camera className="size-4 shrink-0" />
          Štítek přečten: <b>PG 6 LE, 2019</b>
        </div>
        <ul className="space-y-1.5">
          {rows.map(([n, r]) => (
            <li key={n} className="flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs">
              <span className="font-semibold text-primary-900">{n}</span>
              {r === "ok" ? (
                <span className="flex items-center gap-1 rounded-full bg-ok-50 px-2 py-0.5 font-bold text-ok-700"><Check className="size-3" />OK</span>
              ) : (
                <span className="rounded-full bg-danger-50 px-2 py-0.5 font-bold text-danger-700">Závada</span>
              )}
            </li>
          ))}
        </ul>
        <div className="rounded-xl border border-warn-300 bg-warn-50 p-2.5 text-xs text-foreground">
          <p className="flex items-center gap-1 font-bold"><Sparkles className="size-3.5" />Návrh AI</p>
          Manometr v červeném poli, přístroj není natlakován. Opravit a znovu naplnit.
        </div>
        <div className="flex gap-2">
          <span className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-primary-800/40 py-2 text-xs font-bold text-primary-800"><PenLine className="size-3.5" />Podpis</span>
          <span className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-accent-600 py-2 text-xs font-bold text-white"><Send className="size-3.5" />Odeslat</span>
        </div>
      </div>
    </div>
  );
}
