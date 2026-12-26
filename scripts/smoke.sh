#!/bin/sh
# Quick checks after a deployment. They only read.
# Usage: scripts/smoke.sh https://www.example.com   (for staging, set SMOKE_AUTH=user:password)
set -eu
site=${1:?Usage: smoke.sh <site address>}
failed=0
get() { curl --silent --max-time 15 ${SMOKE_AUTH:+--user "$SMOKE_AUTH"} "$@"; }
status() {
  got=$(get --output /dev/null --write-out '%{http_code}' "$site$2" || true)
  if [ "$got" = "$1" ]; then echo "ok    $2 ($got)"; else echo "FAIL  $2: expected $1, got $got"; failed=1; fi
}
status 200 /api/v1/health/ready
status 200 /
status 200 /football
status 200 /discover
status 200 /sign-in
status 200 '/api/v1/athletes?sport=football'
status 401 /api/v1/users/me
status 401 /api/v1/admin/users
status 404 /api/docs
headers=$(get --head "$site/" || true)
for name in content-security-policy strict-transport-security x-content-type-options; do
  if echo "$headers" | grep -qi "^$name:"; then echo "ok    $name"; else echo "FAIL  $name header is missing"; failed=1; fi
done
if get "$site/robots.txt" | grep -q "$site/sitemap.xml"; then echo 'ok    robots.txt names this site'; else echo 'FAIL  robots.txt: check SITE_URL'; failed=1; fi
exit $failed
