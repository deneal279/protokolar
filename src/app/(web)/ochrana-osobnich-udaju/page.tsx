import type { Metadata } from "next";
import { APP } from "@/config/app";
import { OPERATOR, PROCESSORS } from "@/config/legal";
import { LegalArticle } from "@/components/web/legal-article";

export const metadata: Metadata = { title: "Ochrana osobních údajů", alternates: { canonical: "/ochrana-osobnich-udaju" } };

// [OVĚŘIT] Celý text je návrh – nechte zkontrolovat právníkem (GDPR).
export default function OchranaPage() {
  return (
    <LegalArticle title="Ochrana osobních údajů">
      <h2>1. Kdo údaje zpracovává</h2>
      <p>
        {OPERATOR.name}, IČO {OPERATOR.ico}, {OPERATOR.address}. Kontakt pro otázky k osobním údajům: {APP.contactEmail}.
      </p>

      <h2>2. Údaje uživatelů aplikace (jsme správce)</h2>
      <ul>
        <li><b>Účet:</b> jméno, e-mail, telefon, údaje o firmě (IČO, adresa), podpis – pro poskytování služby (plnění smlouvy).</li>
        <li><b>Platby:</b> fakturační údaje a historie plateb – plnění smlouvy a účetní povinnosti. Údaje o kartě k nám nechodí, zpracovává je Stripe.</li>
        <li><b>Technické záznamy:</b> přihlášení a chybové záznamy – oprávněný zájem na bezpečnosti služby.</li>
      </ul>
      <p>Údaje účtu uchováváme po dobu trvání účtu, účetní doklady 10 let dle zákona. [OVĚŘIT]</p>

      <h2>3. Údaje zákazníků uživatelů (jsme zpracovatel)</h2>
      <p>
        Do protokolů zadávají uživatelé údaje svých zákazníků (jméno, adresa, e-mail, podpis, fotky). Správcem těchto údajů je uživatel
        (technik nebo jeho firma), my je zpracováváme jen podle jeho pokynů a pro poskytování služby. Tento vztah upravuje zpracovatelská
        doložka v obchodních podmínkách. [OVĚŘIT – doplnit zpracovatelskou smlouvu]
      </p>

      <h2>4. Umělá inteligence</h2>
      <p>
        Fotky a poznámky, u kterých uživatel použije AI návrh, odesíláme ke zpracování službě Anthropic. Podle jejích podmínek pro firemní
        rozhraní (API) se tato data nepoužívají k trénování modelů. [OVĚŘIT]
      </p>

      <h2>5. Zpracovatelé (subdodavatelé)</h2>
      <ul>
        {PROCESSORS.map((p) => (
          <li key={p.name}>
            <b>{p.name}</b> – {p.purpose} ({p.where})
          </li>
        ))}
      </ul>

      <h2>6. Cookies</h2>
      <p>
        Používáme jen nezbytné cookies pro přihlášení a bezpečnost. Nepoužíváme reklamní ani analytické cookies, proto nevyžadujeme souhlas
        v cookie liště.
      </p>

      <h2>7. Vaše práva</h2>
      <p>
        Máte právo na přístup k údajům, opravu, výmaz, omezení zpracování, přenositelnost a vznést námitku. Napište nám na {APP.contactEmail}.
        Stížnost můžete podat u Úřadu pro ochranu osobních údajů (www.uoou.cz).
      </p>
    </LegalArticle>
  );
}
