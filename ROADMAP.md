# Roadmapa

## Stav fází (verze 1)

- [x] **Fáze 1 – Základ**: projekt, přihlášení/registrace, organizace, zkušební doba, layout aplikace
- [x] **Fáze 2 – Jádro protokolu + Hasicí přístroje** (+ instalace na plochu telefonu – PWA)
- [x] **Fáze 3 – Další šablony** (kominík, kotle, předávací protokol, přejímka)
- [x] **Fáze 4 – Platby a tarify** (Stripe, limity, režim jen čtení)
- [x] **Fáze 5 – Veřejný web** (landing, obory, ceník, právní stránky, SEO)
- [x] **Fáze 6 – Připomínky a plánovač**
- [x] **Fáze 7 – Doladění** (tým a pozvánky, nastavení firmy a vzhledu PDF, průvodce s ukázkou, export, bezpečnost)
- [ ] **Fáze 8 – Spuštění naostro** (účty a klíče, kontrola „Stav služeb“, české e-maily přihlašování, doména)

## K rozhodnutí (byznys)

- **Fair use Profi/Tým (300 protokolů/měs.)**: nyní jen upozornění. Zvážit doplacení za protokoly nad limit
  (např. balíček navíc) – rozhodne provozovatel.
- Doména a odesílací adresa e-mailů (zatím testovací adresa Resend).
- Právní texty (obchodní podmínky, ochrana osobních údajů) – kostra s [OVĚŘIT].
- Obsahové náležitosti protokolů označené [OVĚŘIT] v konfiguraci šablon (`src/templates/<obor>/index.ts`):
  - hasicí přístroje: vyhláška 246/2001 Sb., lhůty tlakových zkoušek
  - kotle: § 17 zákona 201/2012 Sb., interval 3 roky, zákaz kotlů 1. a 2. třídy
  - kominíci: NV 91/2010 Sb. – lhůty podle paliva a výkonu, vzor zprávy
  - předávací protokol a přejímka: formulace prohlášení stran a vad
- Odhad ušetřeného času na protokol (40 min) v `src/config/app.ts`.

## Později (NEdělat ve verzi 1)

- Plný offline režim (ve v1 jen lokální autosave)
- Nativní aplikace do App Store / Google Play
- Vlastní šablony vytvářené uživateli
- Integrace s účetními programy
- Fakturace zakázek technika jeho klientům
- Tisk QR štítků na přístroje a jejich skenování
- Požárně bezpečnostní zařízení (hydranty, nouzové osvětlení, požární dveře)
- Vícejazyčnost

## Před spuštěním webu (fáze 5)

- Doplnit údaje provozovatele v `src/config/legal.ts` a kontaktní e-mail v `src/config/app.ts`.
- Obchodní podmínky a ochranu osobních údajů nechat zkontrolovat právníkem (místa [OVĚŘIT]).
- Ověřit odborná tvrzení v textech oborů `src/templates/<slug>/web.ts`.

## K rozhodnutí (fáze 6)

- Připomínky zákazníkům a plánovač jsou podle ceníku jen v Profi a Tým (+ zkušební verze). Start je nemá. Změna v `PLAN_FEATURES` v `src/config/pricing.ts`.
- Další nápady: odběr kalendáře (Google/Apple) se všemi zakázkami, SMS připomínky, týdenní pohled.

## Po fázi 7 (před ostrým spuštěním)

- Vyzkoušet celý postup se skutečnými klíči (Supabase, Claude, Resend, Stripe) – viz README.
- Limity AI dotazů (`AI.limits` v `src/config/ai.ts`) upravit podle skutečného provozu.
- Export: nejvýš 400 PDF v jednom ZIPu. Kdo jich za rok má víc, potřebuje export po částech (doplnit, až bude potřeba).
