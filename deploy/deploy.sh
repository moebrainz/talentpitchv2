#!/bin/sh
# Runs on the server, in the folder that holds compose.yaml.
# Usage: ./deploy.sh <commit> [--migrate]
# Stops before changing anything if the new version has database migrations and --migrate was not given.
set -eu
cd "$(dirname "$0")"
tag=${1:?Usage: deploy.sh <commit> [--migrate]}
previous=$(sed -n 's/^IMAGE_TAG=//p' .env)
export IMAGE_TAG="$tag" BACKUP_UID="$(id -u)"

docker compose pull --quiet api web
if ! docker compose run --rm --no-deps -T api node_modules/.bin/prisma migrate status; then
  if [ "${2:-}" != --migrate ]; then
    echo 'Stopped: migrations are waiting, or the database cannot be reached (see above). Review them, then deploy with --migrate.' >&2
    exit 1
  fi
  mkdir -p backups
  docker compose run --rm -T backup
  docker compose run --rm --no-deps -T api node_modules/.bin/prisma migrate deploy
fi
# Reference data only: sports, positions, competitions and countries. Safe to repeat.
docker compose run --rm --no-deps -T api node dist/cli/seed.js

if docker compose up --detach --wait --wait-timeout 120; then
  sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$tag/" .env
  echo "Running $tag (before: ${previous:-nothing})"
else
  docker compose logs --tail 50 api web >&2
  if [ -n "$previous" ]; then
    echo "The new version did not become healthy. Going back to $previous." >&2
    IMAGE_TAG="$previous" docker compose up --detach --wait --wait-timeout 120
  fi
  exit 1
fi
