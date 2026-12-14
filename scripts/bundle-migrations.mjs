// Spojí všechny migrace do jednoho souboru supabase/setup.sql (jedno vložení do SQL Editoru).
// Použití: npm run db:bundle   |   kontrola aktuálnosti: node scripts/bundle-migrations.mjs --check
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const dir = "supabase/migrations";
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const out =
  "-- =====================================================================\n" +
  "-- CELÁ DATABÁZE NAJEDNOU – jen pro NOVÝ (prázdný) projekt Supabase.\n" +
  "-- Supabase → SQL Editor → New query → vložit celý soubor → Run.\n" +
  "-- Soubor se generuje příkazem `npm run db:bundle`, neupravujte ho ručně.\n" +
  `-- Obsahuje: ${files.join(", ")}\n` +
  "-- =====================================================================\n\n" +
  files.map((f) => `-- ---------------------------------------------------------------------\n-- ${f}\n-- ---------------------------------------------------------------------\n${readFileSync(join(dir, f), "utf8").trimEnd()}\n`).join("\n");

const target = "supabase/setup.sql";
if (process.argv.includes("--check")) {
  if (!existsSync(target) || readFileSync(target, "utf8") !== out) {
    console.error("supabase/setup.sql není aktuální – spusťte npm run db:bundle");
    process.exit(1);
  }
  console.log("setup.sql je aktuální");
} else {
  writeFileSync(target, out);
  console.log(`Zapsáno ${target} (${files.length} migrací)`);
}
