#!/bin/sh
# Restores a backup into an EMPTY database, all or nothing. It never overwrites data that is already there.
# Usage: TARGET_DATABASE_URL=... scripts/restore.sh <file.dump>
set -eu
: "${TARGET_DATABASE_URL:?Set TARGET_DATABASE_URL to an empty database}"
file=${1:?Usage: restore.sh <file.dump>}
if [ -f "$file.sha256" ]; then (cd "$(dirname "$file")" && sha256sum --check --quiet "$(basename "$file").sha256"); fi
tables=$(psql "$TARGET_DATABASE_URL" -XAtc "SELECT count(*) FROM pg_tables WHERE schemaname = 'public'")
if [ "$tables" != 0 ]; then echo "Stopped: the target database already has $tables tables." >&2; exit 1; fi
pg_restore --exit-on-error --single-transaction --no-owner --no-privileges --dbname="$TARGET_DATABASE_URL" "$file"
psql "$TARGET_DATABASE_URL" -X -c 'SELECT (SELECT count(*) FROM users) AS users, (SELECT count(*) FROM athletes) AS athletes, (SELECT max("createdAt") FROM audit_logs) AS last_audit_entry'
