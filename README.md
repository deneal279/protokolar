# protokolář.cz – Protokoly z terénu

Webová aplikace pro techniky v terénu: nafotit, AI vyplní protokol, technik zkontroluje,
podepíše a pošle PDF zákazníkovi. Stav vývoje viz [ROADMAP.md](ROADMAP.md).

---

## Nasazení krok za krokem (pro neprogramátora)

Potřebujete 2 bezplatné účty: **Supabase** (databáze a přihlášení) a **Vercel** (hosting).
Další služby (AI, e-maily, platby) se přidávají v pozdějších fázích – vždy podle `.env.example`.

### 1. Supabase – databáze

1. Na [supabase.com](https://supabase.com) → **New project**.
   - Název: `protokolar`, heslo databáze si uložte, **Region: Central EU (Frankfurt)**.
2. Po založení otevřete **SQL Editor** → **New query**.
3. Postupně zkopírujte obsah souborů ze složky `supabase/migrations/` (v pořadí podle čísla)
   a vždy klikněte **Run**. Má se objevit „Success“.
4. **Project Settings → API**: opište si
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` → `SUPABASE_SERVICE_ROLE_KEY` (tajné!)

### 2. Vercel – zveřejnění aplikace

1. Na [vercel.com](https://vercel.com) se přihlaste přes GitHub → **Add New → Project** → vyberte repozitář `protokolar`.
2. V části **Environment Variables** vložte proměnné z kroku 1.4 a navíc
   `NEXT_PUBLIC_SITE_URL` = adresa, kterou vám Vercel přidělí (např. `https://protokolar.vercel.app`).
   Adresu znáte až po prvním nasazení – pak ji doplňte a dejte **Redeploy**.
3. Klikněte **Deploy**.

### 3. Supabase – adresy pro přihlášení

V Supabase → **Authentication → URL Configuration**:
- **Site URL**: vaše adresa z Vercelu (např. `https://protokolar.vercel.app`)
- **Redirect URLs**: přidejte `https://protokolar.vercel.app/auth/callback`
  (a pro lokální vývoj `http://localhost:3000/auth/callback`)

Volitelně přihlášení přes Google: **Authentication → Sign In / Providers → Google**
(vyžaduje OAuth klíč z Google Cloud Console – návod je přímo u nastavení v Supabase).

### 4. AI a e-maily (fáze 2)

1. **Claude API**: [console.anthropic.com](https://console.anthropic.com) → **API Keys** → **Create Key**.
   Ve Vercelu přidejte proměnnou `ANTHROPIC_API_KEY`. Nastavte si tam i měsíční limit útraty (Billing → Limits).
2. **Resend**: [resend.com](https://resend.com) → **API Keys** → **Create API Key**.
   Ve Vercelu přidejte `RESEND_API_KEY` a `EMAIL_FROM`.
   Dokud nemáte vlastní doménu, nechte `EMAIL_FROM="protokolář.cz <onboarding@resend.dev>"` –
   e-maily pak ale dojdou **jen na adresu, se kterou jste se v Resendu registrovali** (na zkoušení stačí).
3. Ve Vercelu **Deployments → ⋯ → Redeploy**, aby se nové klíče načetly.

### 5. Platby – Stripe (fáze 4)

Ceny a produkty se ve Stripe založí **samy** při první platbě – nic v ceníku Stripe nevyplňujete.

1. Na [stripe.com](https://stripe.com) si založte účet. Nahoře nechte zapnutý **Test mode** (zkušební režim, platí se jen testovací kartou).
2. **Developers → API keys** → `Secret key` (začíná `sk_test_`) → ve Vercelu proměnná `STRIPE_SECRET_KEY`.
3. **Developers → Webhooks → Add endpoint**:
   - URL: `https://VASE-ADRESA/api/stripe/webhook`
   - Události: `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
     `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
   - Po uložení zkopírujte **Signing secret** (`whsec_…`) → ve Vercelu `STRIPE_WEBHOOK_SECRET`.
4. **Settings → Billing → Customer portal** → jednou klikněte **Save** (zapne stránku „Karta, faktury, zrušení“).
5. V Supabase spusťte migraci `0003_platby.sql` (SQL Editor, jako v kroku 1).
6. Ve Vercelu **Redeploy**. Vyzkoušení: Nastavení → Předplatné → vyberte tarif → karta `4242 4242 4242 4242`, libovolné budoucí datum a CVC.

Až budete chtít vybírat skutečné peníze: ve Stripe dokončete ověření firmy, přepněte Test mode vypnout
a kroky 2–4 zopakujte s ostrými klíči (`sk_live_…`).

### 6. Připomínky a plánovač (fáze 6)

1. V Supabase spusťte migraci `0004_pripominky.sql` (SQL Editor).
2. Ve Vercelu přidejte proměnnou `CRON_SECRET` – libovolný dlouhý náhodný text (40+ znaků, např. z generátoru hesel).
3. **Redeploy**. Vercel pak sám každý den v 7:00 (v zimě, v létě v 8:00) spustí rozesílání připomínek –
   nastavení je v souboru `vercel.json`, nic dalšího se neklikají.
4. Kontrola: Vercel → projekt → **Settings → Cron Jobs** – má tam být `/api/cron/reminders`.

Připomínky zákazníkům potřebují zapnuté e-maily (Resend). Bez vlastní domény dojdou jen na váš e-mail.

### 7. Tým, nastavení firmy, export (fáze 7)

1. V Supabase spusťte migraci `0005_tym.sql` (SQL Editor).
2. **Redeploy** není potřeba – nic nového se nenastavuje.
3. Pozvánky kolegům odcházejí e-mailem přes Resend. Kolega se registruje stejným e-mailem, na který přišla pozvánka.

Pozor: bez vlastní domény posílá Supabase ověřovací e-maily jen v omezeném počtu (pár za hodinu).
Pro testování to stačí. Později napojíme vlastní odesílání přes Resend.

---

## Pro vývojáře

```bash
npm install
cp .env.example .env.local   # doplňte klíče
npm run dev                  # http://localhost:3000
```

- `npm run build` – produkční build
- `bash supabase/tests/run.sh` – test migrací a pravidel přístupu (RLS) na lokálním PostgreSQL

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
