#!/bin/sh
# Loads the three workflows into n8n, and two empty credentials for you to fill
# in there. Safe to run again: it never overwrites credentials.
set -eu
cd "$(dirname "$0")"

[ -f .env ] || { echo "Copy n8n/.env.example to n8n/.env first."; exit 1; }
CONVEX_SITE_URL=$(sed -n 's/^CONVEX_SITE_URL=//p' .env | sed 's|/*$||')
case "$CONVEX_SITE_URL" in
  *your-deployment*) echo "Set CONVEX_SITE_URL in n8n/.env first."; exit 1 ;;
  http*) ;;
  *) echo "CONVEX_SITE_URL in n8n/.env must start with https://"; exit 1 ;;
esac

in_n8n() { docker compose exec -T n8n "$@"; }

if in_n8n n8n export:credentials --id=LendLoopSecret01 >/dev/null 2>&1; then
  echo "The credentials are already there, so they were left alone."
else
  in_n8n sh -c 'cat > /tmp/credentials.json' < credentials.json
  in_n8n n8n import:credentials --input=/tmp/credentials.json
fi

for file in workflows/*.json; do
  sed "s|https://your-deployment-123.convex.site|$CONVEX_SITE_URL|" "$file" |
    in_n8n sh -c 'cat > /tmp/workflow.json'
  in_n8n n8n import:workflow --input=/tmp/workflow.json
done

echo "Done. Open http://localhost:5678 to add your secrets and publish."
