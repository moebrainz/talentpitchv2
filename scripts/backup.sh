#!/bin/sh
# Writes a compressed copy of the database and checks that it can be read back.
# Usage: DATABASE_URL=... scripts/backup.sh <folder>
set -eu
umask 077
: "${DATABASE_URL:?Set DATABASE_URL}"
folder=${1:?Usage: backup.sh <folder>}
tables=$(psql "$DATABASE_URL" -XAtc "SELECT count(*) FROM pg_tables WHERE schemaname = 'public'")
if [ "$tables" = 0 ]; then
  echo 'The database has no tables yet, so there is nothing to back up.' >&2
  exit 0
fi
file="$folder/unboxtalent-$(date -u +%Y%m%dT%H%M%SZ).dump"
trap 'rm -f "$file.partial"' EXIT
pg_dump --format=custom --no-owner --no-privileges --file="$file.partial" "$DATABASE_URL"
pg_restore --list "$file.partial" | grep -q 'TABLE DATA public users ' || { echo 'The backup has no users table.' >&2; exit 1; }
mv "$file.partial" "$file"
(cd "$folder" && sha256sum "$(basename "$file")" > "$(basename "$file").sha256")
echo "$file"
