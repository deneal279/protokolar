# protokolář.cz – Protokoly z terénu

Webová aplikace pro techniky v terénu: nafotit, AI vyplní protokol, technik zkontroluje,
podepíše a pošle PDF zákazníkovi. Stav vývoje viz [ROADMAP.md](ROADMAP.md).

---

## Spuštění krok za krokem (pro neprogramátora)

Počítejte zhruba se 2 hodinami. Postupujte v tomto pořadí. Po každém kroku se můžete podívat do aplikace na
**Nastavení → Stav služeb**: zelená = hotovo, červená = co ještě chybí a co s tím udělat.

Budete potřebovat účty (vše jde založit zdarma, platí se až za skutečné použití):

| Služba | K čemu | Cena na začátku |
|---|---|---|
| GitHub | uložený kód (už máte) | zdarma |
| Supabase | databáze, přihlášení, fotky | zdarma (později cca 25 USD/měs.) |
| Vercel | běh aplikace na internetu | zdarma (pro firmu cca 20 USD/měs.) |
| Anthropic (Claude) | AI vyplňování | podle použití, cca jednotky Kč za protokol |
| Resend | odesílání e-mailů | zdarma do 3 000 e-mailů/měs. |
| Stripe | platby kartou | poplatek z každé platby |
| Doména (např. Forpsi, Wedos) | vlastní adresa webu a e-mailů | cca 200–300 Kč/rok |

Ceny jsou orientační – aktuální najdete na webu každé služby. Bezplatný tarif Vercelu je jen pro nekomerční
projekty; jakmile začnete brát peníze, přejděte na placený (Pro).

Proměnné prostředí (klíče) se vkládají jen do **Vercel → projekt → Settings → Environment Variables**.
Seznam všech je v souboru `.env.example`. Po každé změně proměnných: **Deployments → ⋯ → Redeploy**.

### Krok 1. Supabase – databáze

1. [supabase.com](https://supabase.com) → **New project**. Název `protokolar`, heslo databáze si uložte,
   **Region: Central EU (Frankfurt)**.
2. **SQL Editor → New query** → vložte celý obsah souboru **`supabase/setup.sql`** → **Run** → má se objevit „Success“.
   (Soubor obsahuje všechny migrace najednou. Jen pro nový, prázdný projekt.)
3. **Project Settings → API** – opište si:
   - `Project URL` → proměnná `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` → `SUPABASE_SERVICE_ROLE_KEY` (tajné!)

### Krok 2. Vercel – aplikace na internetu

1. [vercel.com](https://vercel.com) → přihlásit přes GitHub → **Add New → Project** → repozitář `protokolar`.
2. Do **Environment Variables** vložte 3 proměnné z kroku 1 a navíc:
   - `ADMIN_EMAILS` = váš e-mail (jen vy pak uvidíte stránku Stav služeb)
   - `CRON_SECRET` = dlouhý náhodný text (40+ znaků, např. z generátoru hesel)
3. **Deploy**. Vercel přidělí adresu, např. `https://protokolar.vercel.app`.
4. Doplňte proměnnou `NEXT_PUBLIC_SITE_URL` = tato adresa → **Redeploy**.

### Krok 3. Supabase – přihlašování

1. **Authentication → URL Configuration**:
   - **Site URL**: adresa z Vercelu
   - **Redirect URLs**: `https://VASE-ADRESA/auth/callback`
2. **Authentication → Emails (Templates)**: pro každou šablonu zkopírujte text ze složky
   `supabase/email-templates/` (předmět je v prvním řádku souboru):
   *Confirm signup* = 1, *Invite user* = 2, *Magic Link* = 3, *Change Email Address* = 4, *Reset Password* = 5.
3. Teď se na své adrese zaregistrujte. Přijde potvrzovací e-mail → potvrdit → jste v aplikaci.
   Otevřete **Nastavení → Stav služeb**.

### Krok 4. Claude – AI

1. [console.anthropic.com](https://console.anthropic.com) → **API Keys → Create Key** → proměnná `ANTHROPIC_API_KEY`.
2. **Billing**: nabijte kredit a nastavte **měsíční limit útraty** (např. 50 USD), ať nemůže nic přerůst.
3. Redeploy.

### Krok 5. Resend – e-maily

1. [resend.com](https://resend.com) → **API Keys → Create API Key** (stačí oprávnění *Sending access*) → `RESEND_API_KEY`.
2. Bez vlastní domény nastavte `EMAIL_FROM="Protokoly <onboarding@resend.dev>"` – e-maily pak dojdou
   **jen na váš e-mail** (na vyzkoušení stačí).
3. S doménou: **Domains → Add domain** → DNS záznamy, které Resend ukáže, zadejte u správce domény →
   po ověření `EMAIL_FROM="Protokoly <protokoly@vase-domena.cz>"`.
4. Aby i e-maily z přihlašování (registrace, heslo) chodily spolehlivě: v Supabase
   **Project Settings → Authentication → SMTP Settings → Enable custom SMTP**:
   host `smtp.resend.com`, port `465`, uživatel `resend`, heslo = váš Resend klíč,
   odesílatel = stejná adresa jako v `EMAIL_FROM`. (Vestavěné e-maily Supabase mají limit pár za hodinu.)
5. Redeploy.

### Krok 6. Stripe – platby

Ceny a produkty se ve Stripe založí **samy** při první platbě – v ceníku Stripe nic nevyplňujete.

1. [stripe.com](https://stripe.com) → účet. Nechte zapnutý **Test mode** (platí se jen testovací kartou).
2. **Developers → API keys** → `Secret key` (`sk_test_…`) → `STRIPE_SECRET_KEY`.
3. **Developers → Webhooks → Add endpoint**:
   - URL: `https://VASE-ADRESA/api/stripe/webhook`
   - Události: `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
     `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
   - **Signing secret** (`whsec_…`) → `STRIPE_WEBHOOK_SECRET`.
4. **Settings → Billing → Customer portal** → jednou **Save**.
5. Redeploy. Zkouška: Nastavení → Předplatné → tarif → karta `4242 4242 4242 4242`, libovolné budoucí datum a CVC.

Skutečné peníze: ve Stripe dokončete ověření firmy a bankovní účet, vypněte Test mode a kroky 2–4
zopakujte s ostrými klíči (`sk_live_…`).

### Krok 7. Kontrola a vyzkoušení

1. **Nastavení → Stav služeb** – vše zelené (oranžová = funguje, jen s omezením).
2. Vercel → **Settings → Cron Jobs** – má tam být `/api/cron/reminders` (připomínky se rozesílají každé ráno).
3. Projděte si celý protokol od fotky po podpis a odeslání PDF sami sobě.
4. Dvě denní úlohy (připomínky a mazání dat 24 měsíců po konci předplatného) běží společně; jejich poslední běh uvidíte ve Stavu služeb.
   Tam jsou i chyby za poslední týden. O nových chybách chodí e-mail na `ADMIN_EMAILS`.
5. Pozvěte kolegu (Nastavení → Uživatelé) a vyzkoušejte to z jeho telefonu.

### Aplikace v telefonu (bez App Storu a Google Play)

Nic se nenastavuje, funguje hned po kroku 2. Na adrese `https://VASE-ADRESA/aplikace` je návod pro zákazníky:
na Androidu tlačítko, na iPhonu postup přes Safari → Sdílet → Přidat na plochu. Stejný návod je v aplikaci
v Nastavení → Aplikace v telefonu.

### Krok 8. Vlastní doména (až budete chtít)

1. Vercel → **Settings → Domains** → přidat doménu → u správce domény nastavit záznamy, které Vercel ukáže.
2. Změnit `NEXT_PUBLIC_SITE_URL` na novou adresu, v Supabase upravit **Site URL** a **Redirect URLs**,
   ve Stripe adresu webhooku → Redeploy.

### Aktualizace databáze u už běžícího projektu

Když přibude nová migrace (soubor v `supabase/migrations/`), spusťte v SQL Editoru **jen ten nový soubor**,
ne `setup.sql`.

---

## Pro vývojáře

```bash
npm install
cp .env.example .env.local   # doplňte klíče
npm run dev                  # http://localhost:3000
```

- `npm run build` – produkční build
- `bash supabase/tests/run.sh` – test migrací a pravidel přístupu (RLS) na lokálním PostgreSQL

### Vzhled

- Barvy, zaoblení a řezy písma: `src/app/globals.css`. Značka (logo): `src/config/mark.ts`.
- Po změně značky spusťte `npm run icons` – vyrobí ikony a úvodní obrazovky pro iPhone.
- `public/nahledy/*.webp` jsou první strany PDF z `public/ukazky/`; po změně vzhledu PDF je obnovte.

### Struktura

| Složka | Obsah |
|---|---|
| `src/config/app.ts` | Název aplikace a základní nastavení (jediné místo) |
| `src/config/pricing.ts` | Ceník (jediné místo) |
| `src/templates/` | Šablony oborů (konfigurace) |
| `src/app/(web)` | Veřejný web |
| `src/app/(auth)` | Přihlášení, registrace |
| `src/app/app` | Aplikace po přihlášení |
| `src/lib/supabase` | Připojení k databázi |
| `supabase/migrations` | Databázové tabulky a pravidla přístupu |

Technologie: Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Supabase, lucide-react, Zod.
