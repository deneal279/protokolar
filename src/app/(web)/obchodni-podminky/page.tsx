import type { Metadata } from "next";
import { APP } from "@/config/app";
import { OPERATOR } from "@/config/legal";
import { PAST_DUE_GRACE_DAYS, SINGLE, TRIAL } from "@/config/pricing";
import { LegalArticle } from "@/components/web/legal-article";

export const metadata: Metadata = { title: "Obchodní podmínky", alternates: { canonical: "/obchodni-podminky" } };

// [OVĚŘIT] Celý text je návrh – nechte zkontrolovat právníkem.
export default function ObchodniPodminkyPage() {
  return (
    <LegalArticle title="Obchodní podmínky">
      <h2>1. Provozovatel</h2>
      <p>
        Službu {APP.name} provozuje {OPERATOR.name}, IČO {OPERATOR.ico}, se sídlem {OPERATOR.address} („provozovatel“). {OPERATOR.register}{" "}
        Provozovatel není plátcem DPH. Kontakt: {APP.contactEmail}.
      </p>

      <h2>2. Služba</h2>
      <p>
        {APP.name} je webová aplikace pro tvorbu, podpis, odeslání a archivaci protokolů z kontrol a prohlídek. Je určena podnikatelům
        (uživatel uzavírá smlouvu v rámci své podnikatelské činnosti).
      </p>

      <h2>3. Registrace a zkušební verze</h2>
      <ul>
        <li>Registrací vzniká uživatelský účet firmy (organizace). Uživatel odpovídá za pravdivost údajů a za ochranu přístupu ke svému účtu.</li>
        <li>Zkušební verze je zdarma a trvá {TRIAL.days} dní nebo do vytvoření {TRIAL.protocolLimit} protokolů, podle toho, co nastane dřív.</li>
        <li>Po skončení zkušební verze přejde účet do režimu jen pro čtení, dokud uživatel nezvolí placený tarif nebo nezakoupí protokoly.</li>
      </ul>

      <h2>4. Ceny a platby</h2>
      <ul>
        <li>Aktuální ceny jsou uvedeny v ceníku na webu. Ceny jsou konečné, provozovatel není plátcem DPH.</li>
        <li>Předplatné se platí kartou předem na měsíc nebo na rok a automaticky se obnovuje. Platby zpracovává Stripe.</li>
        <li>Při změně tarifu se rozdíl v ceně poměrně dorovná v následující platbě.</li>
        <li>Jednotlivě zakoupené protokoly platí {SINGLE.pack.validityMonths} měsíců od nákupu a nevracejí se.</li>
        <li>Pokud platba předplatného neproběhne, zůstává účet funkční ještě {PAST_DUE_GRACE_DAYS} dní, poté přejde do režimu jen pro čtení.</li>
        <li>Faktura (daňový doklad neplátce) je k dispozici v aplikaci.</li>
      </ul>

      <h2>5. Zrušení</h2>
      <p>
        Předplatné lze kdykoli zrušit v aplikaci. Celý účet i s daty lze smazat v Nastavení → Smazat účet. Platí do konce zaplaceného období, poměrná část se nevrací. Po zrušení zůstává účet v režimu
        jen pro čtení a uživatel si může stáhnout své protokoly. [OVĚŘIT] Data účtu bez předplatného provozovatel smaže po 24 měsících od konce
        posledního předplatného, předem na to upozorní e-mailem.
      </p>

      <h2>6. Umělá inteligence a odpovědnost za obsah</h2>
      <ul>
        <li>Aplikace využívá umělou inteligenci, která pouze navrhuje obsah (např. čte údaje ze štítků nebo formuluje text z poznámek).</li>
        <li>Každý údaj kontroluje a potvrzuje uživatel. Za obsah protokolu a jeho soulad s právními předpisy odpovídá technik, který jej podepsal.</li>
        <li>Šablony protokolů jsou pomůcka. Provozovatel neodpovídá za to, že pokrývají všechny požadavky předpisů v konkrétním případě.</li>
      </ul>

      <h2>7. Dostupnost a omezení odpovědnosti</h2>
      <p>
        Provozovatel usiluje o nepřetržitou dostupnost služby, nezaručuje ji však. Odpovědnost provozovatele za škodu je omezena do výše
        ceny zaplacené uživatelem za posledních 12 měsíců, v rozsahu, v jakém to právní předpisy dovolují. [OVĚŘIT]
      </p>

      <h2>8. Data uživatele</h2>
      <p>
        Data (protokoly, fotky, údaje o klientech) patří uživateli. Provozovatel je zpracovává jen pro poskytování služby jako zpracovatel
        osobních údajů. Podrobnosti v dokumentu Ochrana osobních údajů.
      </p>

      <h2>9. Zpracování osobních údajů pro uživatele (čl. 28 GDPR)</h2>
      <p>Uživatel je správcem osobních údajů svých zákazníků, provozovatel jejich zpracovatelem. Tento bod je smlouvou o zpracování. [OVĚŘIT]</p>
      <ul>
        <li>Předmět a účel: vedení, podpis, odeslání a archivace protokolů a připomínek. Doba: po dobu trvání účtu.</li>
        <li>Údaje: jméno, adresa, kontakty, IČO, podpis, fotky a obsah protokolů zákazníků uživatele a osob u kontroly přítomných.</li>
        <li>Provozovatel zpracovává údaje jen podle pokynů uživatele daných používáním aplikace a zavazuje k mlčenlivosti všechny, kdo k nim mají přístup.</li>
        <li>Provozovatel údaje chrání šifrovaným přenosem, oddělením dat firem, řízením přístupu a zálohováním.</li>
        <li>Uživatel souhlasí se zapojením dalších zpracovatelů uvedených v dokumentu Ochrana osobních údajů. O změně ho provozovatel informuje nejméně 30 dní předem a uživatel může vznést námitku.</li>
        <li>Provozovatel pomáhá uživateli vyřídit žádosti dotčených osob a bez zbytečného odkladu mu oznámí porušení zabezpečení.</li>
        <li>Po skončení si uživatel může data stáhnout; smaže je sám v nastavení, nebo je smaže provozovatel podle bodu 5.</li>
        <li>Provozovatel poskytne informace potřebné k doložení splnění těchto povinností a umožní přiměřený audit.</li>
      </ul>

      <h2>10. Změny podmínek a závěr</h2>
      <p>
        Provozovatel může podmínky měnit; o změně informuje e-mailem nejméně 30 dní předem. Pokud uživatel se změnou nesouhlasí, může
        předplatné zrušit. Vztahy se řídí právem České republiky.
      </p>
    </LegalArticle>
  );
}
