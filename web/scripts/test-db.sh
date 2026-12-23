#!/usr/bin/env bash
# Runs the database tests against a throwaway local Postgres database.
# Needs psql and a local Postgres you can connect to (set PG* variables if needed).
set -euo pipefail
cd "$(dirname "$0")/.."
DB="${TEST_DB:-ttc_test}"
psql -q -X -d postgres -c "drop database if exists $DB" -c "create database $DB" >/dev/null
run() { psql -q -X -v ON_ERROR_STOP=1 -d "$DB" -f "$1" >/dev/null; }
run supabase/tests/local_auth_stub.sql
for f in supabase/migrations/*.sql; do run "$f"; done
if [ -f supabase/seed.sql ]; then run supabase/seed.sql; fi
for f in supabase/tests/*_test.sql; do
  echo "Running $f"
  psql -q -X -v ON_ERROR_STOP=1 -o /dev/null -d "$DB" -f "$f"
done
psql -q -X -d postgres -c "drop database if exists $DB" >/dev/null
echo "ALL DB TESTS PASSED"
