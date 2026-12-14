/** Texty veřejného webu pro jeden obor (stránka /obory/<slug>). Konfigurace, ne kód. */
export interface TemplateWeb {
  /** Titulek pro vyhledávače (do 60 znaků). */
  seoTitle: string;
  /** Popis pro vyhledávače (do 160 znaků). */
  seoDescription: string;
  /** Hlavní nadpis stránky. */
  headline: string;
  /** Odstavec pod nadpisem. */
  intro: string;
  /** Pro koho to je (krátce). */
  audience: string;
  /** Co dnes bolí – 3 body. */
  pains: string[];
  /** Co aplikace umí právě pro tento obor. */
  features: { title: string; text: string }[];
  /** Časté dotazy. Odborné/právní tvrzení označit [OVĚŘIT] v komentáři. */
  faq: { q: string; a: string }[];
}
