#!/bin/sh
# Make sure the app's database and file bucket exist on Cloudflare, creating them on first deploy,
# and write the database's ID into this checkout's wrangler.jsonc. Run by CI before a deploy.
# The ID is looked up by name each time, so it never needs to be committed or stored as a secret.
set -eu

name=$(grep -o '"database_name": *"[^"]*"' wrangler.jsonc | head -1 | cut -d'"' -f4)
bucket=$(grep -o '"bucket_name": *"[^"]*"' wrangler.jsonc | head -1 | cut -d'"' -f4)
wrangler() { pnpm exec wrangler "$@"; }

find_id() { wrangler d1 list --json | node -e "
  let s = ''; process.stdin.on('data', (c) => (s += c)).on('end', () => {
    const db = JSON.parse(s).find((d) => d.name === process.argv[1])
    process.stdout.write(db ? db.uuid : '')
  })" "$name"; }

id=$(find_id)
if [ -z "$id" ]; then
  echo "Creating database $name"
  wrangler d1 create "$name" >/dev/null
  id=$(find_id)
fi
[ -n "$id" ] || { echo "Could not find or create database $name" >&2; exit 1; }
# Only the first placeholder: later ones are in commented-out examples.
sed -i "0,/DATABASE_ID/s//$id/" wrangler.jsonc

if ! wrangler r2 bucket info "$bucket" >/dev/null 2>&1; then
  echo "Creating bucket $bucket"
  wrangler r2 bucket create "$bucket" >/dev/null
fi
echo "Database and bucket ready"
