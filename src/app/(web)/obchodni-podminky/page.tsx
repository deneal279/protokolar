import type { Metadata } from "next";
import { APP } from "@/config/app";

export const metadata: Metadata = { title: "Obchodní podmínky" };

export default function ObchodniPodminkyPage() {
  return (
    <article className="prose mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-extrabold text-primary-900">Obchodní podmínky</h1>
      <p className="mt-4 rounded-xl bg-warn-100 p-4 text-warn-700">[OVĚŘIT] Kostra – právní text dodá provozovatel.</p>
      <div className="mt-6 space-y-4 text-foreground">
        <h2 className="text-xl font-bold">1. Provozovatel</h2>
        <p>[OVĚŘIT] Jméno / IČO / adresa provozovatele služby {APP.name}.</p>
        <h2 className="text-xl font-bold">2. Služba</h2>
        <p>[OVĚŘIT] Popis služby, zkušební doba {APP.trialDays} dní, tarify a platby.</p>
        <h2 className="text-xl font-bold">3. Odpovědnost za obsah protokolů</h2>
        <p>
          Umělá inteligence pouze navrhuje obsah. Každý údaj kontroluje a potvrzuje technik. Za obsah protokolu odpovídá
          technik, který jej podepsal. [OVĚŘIT]
        </p>
        <h2 className="text-xl font-bold">4. Zrušení a data</h2>
        <p>[OVĚŘIT] Předplatné lze zrušit kdykoli ke konci zaplaceného období. Archiv zůstává ke stažení 12 měsíců.</p>
      </div>
    </article>
  );
}
