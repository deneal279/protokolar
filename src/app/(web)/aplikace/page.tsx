import type { Metadata } from "next";
import { InstallGuide } from "@/components/pwa/install-guide";
import { InstallQr } from "@/components/pwa/install-qr";
import { Section } from "@/components/web/section";
import { Faq } from "@/components/web/faq";
import { APP } from "@/config/app";

export const metadata: Metadata = {
  title: "Aplikace do iPhonu a Androidu",
  description: `Jak si dát ${APP.name} na plochu telefonu bez App Storu a Google Play. Postup pro iPhone, iPad i Android.`,
  alternates: { canonical: "/aplikace" },
};

const FAQ = [
  { q: "Proč není v App Storu ani na Google Play?", a: "Není to potřeba. Aplikace se do telefonu přidá přímo z webu, zabere minimum místa a máte v ní vždy nejnovější verzi. Nic neaktualizujete." },
  { q: "V čem se liší od stránky v prohlížeči?", a: "Má vlastní ikonu, otevře se na celou obrazovku bez adresního řádku a pamatuje si přihlášení. Fotoaparát i podpis prstem fungují stejně." },
  { q: "Funguje i na tabletu a počítači?", a: "Ano. V Chromu a Edgi na počítači ji přidáte ikonou instalace v adresním řádku." },
  { q: "Jak ji odeberu?", a: "Jako každou jinou: podržte ikonu a zvolte Smazat nebo Odinstalovat. Protokoly zůstanou ve vašem účtu." },
];

export default function AplikacePage() {
  return (
    <>
      <section className="bg-primary-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:py-20 lg:grid-cols-2 lg:gap-16">
          <div>
            <h1 className="text-4xl font-bold sm:text-5xl">Do telefonu přímo odsud, bez obchodu s aplikacemi</h1>
            <p className="mt-5 max-w-lg text-lg text-primary-100">Funguje na iPhonu i Androidu. Přidáte ji na plochu a otevírá se jako každá jiná aplikace.</p>
            <InstallQr />
          </div>
          <InstallGuide />
        </div>
      </section>
      <Section title="Na co se lidé ptají">
        <Faq items={FAQ} />
      </Section>
    </>
  );
}
