#!/bin/sh
# One-time: add the new Payment table, only if nothing existing would change.
set -e
npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel prisma/schema.prisma --script > /tmp/diff.sql
echo "=== PLANNED SQL ==="; cat /tmp/diff.sql; echo "=== END SQL ==="
if grep -Eiq 'DROP|ALTER COLUMN|RENAME|TRUNCATE|DELETE FROM|ALTER TYPE' /tmp/diff.sql; then echo "NOT ADDITIVE, stopping"; exit 1; fi
if grep -Ei 'CREATE TABLE' /tmp/diff.sql | grep -vq '"Payment"'; then echo "UNEXPECTED TABLE, stopping"; exit 1; fi
npx prisma db push --skip-generate
npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel prisma/schema.prisma --exit-code && echo "=== SCHEMA IN SYNC ==="
