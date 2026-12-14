import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ochrana osobních údajů" };

export default function OchranaPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-extrabold text-primary-900">Ochrana osobních údajů</h1>
      <p className="mt-4 rounded-xl bg-warn-100 p-4 text-warn-700">[OVĚŘIT] Kostra – právní text dodá provozovatel.</p>
      <div className="mt-6 space-y-4">
        <h2 className="text-xl font-bold">Kde jsou data uložena</h2>
        <p>Data ukládáme na serverech v Evropské unii (Supabase, region EU).</p>
        <h2 className="text-xl font-bold">Správce a zpracovatel</h2>
        <p>[OVĚŘIT] Pro údaje klientů technika je správcem technik, provozovatel je zpracovatelem.</p>
        <h2 className="text-xl font-bold">Zpracovatelé</h2>
        <p>[OVĚŘIT] Supabase (databáze), Vercel (hosting), Anthropic (AI), Resend (e-maily), Stripe (platby).</p>
      </div>
    </article>
  );
}
