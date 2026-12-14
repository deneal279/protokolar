#!/usr/bin/env bash
# Lokální test migrací a RLS na čisté PostgreSQL (bez Supabase).
# Použití: bash supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
PGBIN=$(ls -d /usr/lib/postgresql/*/bin | tail -1)
DATA=$(mktemp -d)
PORT=55432
# PostgreSQL nesmí běžet pod rootem – v kontejneru použijeme uživatele postgres.
RUN=()
if [ "$(id -u)" = "0" ]; then chown postgres "$DATA"; RUN=(runuser -u postgres --); fi
"${RUN[@]}" "$PGBIN/initdb" -D "$DATA" -U postgres >/dev/null
"${RUN[@]}" "$PGBIN/pg_ctl" -D "$DATA" -o "-p $PORT -k $DATA" -l "$DATA/log" start >/dev/null
trap '"${RUN[@]}" "$PGBIN/pg_ctl" -D "$DATA" stop >/dev/null; rm -rf "$DATA"' EXIT
PSQL=(psql -h "$DATA" -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -d postgres)
"${PSQL[@]}" -f supabase/tests/supabase_stub.sql
for f in supabase/migrations/*.sql; do
  echo "Migrace: $f"
  "${PSQL[@]}" -f "$f"
done
for f in supabase/tests/test_*.sql; do
  echo "Test: $f"
  "${PSQL[@]}" -f "$f"
done
# Jednosouborová verze (supabase/setup.sql) musí být aktuální a projít na čisté databázi
node scripts/bundle-migrations.mjs --check
"${PSQL[@]}" -c "create database setup_test"
psql -h "$DATA" -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -d setup_test -f supabase/tests/supabase_stub.sql
psql -h "$DATA" -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -d setup_test -f supabase/setup.sql
echo "Test: supabase/setup.sql"
echo "VŠE OK"
