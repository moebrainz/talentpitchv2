#!/bin/sh
# Proves that a database can be backed up and brought back: backs up SOURCE, restores it into an empty TARGET,
# and compares the number of rows in every table.
# Usage: SOURCE_DATABASE_URL=... TARGET_DATABASE_URL=... scripts/check-restore.sh
set -eu
: "${SOURCE_DATABASE_URL:?}" "${TARGET_DATABASE_URL:?}"
here=$(dirname "$0")
folder=$(mktemp -d)
trap 'rm -rf "$folder"' EXIT
file=$(DATABASE_URL="$SOURCE_DATABASE_URL" "$here/backup.sh" "$folder")
"$here/restore.sh" "$file"
counts="SELECT relname, (xpath('/row/c/text()', query_to_xml('SELECT count(*) AS c FROM \"' || relname || '\"', false, true, '')))[1]::text
  FROM pg_class WHERE relkind = 'r' AND relnamespace = 'public'::regnamespace ORDER BY relname"
psql "$SOURCE_DATABASE_URL" -XAtc "$counts" > "$folder/source"
psql "$TARGET_DATABASE_URL" -XAtc "$counts" > "$folder/target"
diff "$folder/source" "$folder/target"
echo "Restored $(wc -l < "$folder/source") tables with matching row counts."
