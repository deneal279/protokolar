@AGENTS.md

# Pravidla projektu

- Aplikace je celá česky (UI, chyby, e-maily, PDF), vykání. Ceny v Kč bez DPH.
- Název aplikace jen v `src/config/app.ts` (`APP.name`). Ceník jen v `src/config/pricing.ts`.
- Šablony oborů: `src/templates/<slug>/` – konfigurace, ne kód. Odborné/právní údaje [OVĚŘIT] drž v konfiguraci.
- Next.js 16: `middleware` se jmenuje `proxy` (`src/proxy.ts`), `params`/`searchParams`/`cookies()` jsou async.
- Databáze: migrace v `supabase/migrations/`, každá tabulka má RLS podle organizace.
  Test migrací a RLS: `bash supabase/tests/run.sh` (lokální PostgreSQL).
- Omezení tarifů vynucovat na serveru. Klíče jen v env proměnných.
- Uživatel není programátor: po každé fázi shrnutí + návod na vyzkoušení na klik.
