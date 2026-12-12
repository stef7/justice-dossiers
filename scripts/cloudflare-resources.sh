#!/bin/sh
# Make sure the app's database and file bucket exist on Cloudflare, creating them on first deploy,
# and write the database's ID into this checkout's wrangler.jsonc. Run by CI before a deploy.
# The ID is looked up by name each time, so it never needs to be committed or stored as a secret.
set -eu

name=$(grep -o '"database_name": *"[^"]*"' wrangler.jsonc | head -1 | cut -d'"' -f4)
bucket=$(grep -o '"bucket_name": *"[^"]*"' wrangler.jsonc | head -1 | cut -d'"' -f4)
# Where new resources are made: next to the people who use the app, since every page waits on
# several database round trips. Location hints apply only when a resource is created.
location=$(grep -o '"location_hint": *"[^"]*"' wrangler.jsonc | head -1 | cut -d'"' -f4)
# A database to copy everything from when the app's database is first created, to move the
# data to a new location. Only consulted on that first deploy.
copy_from=$(grep -o '"copy_from_database": *"[^"]*"' wrangler.jsonc | head -1 | cut -d'"' -f4)
wrangler() { pnpm exec wrangler "$@"; }

find_id() { wrangler d1 list --json | node -e "
  let s = ''; process.stdin.on('data', (c) => (s += c)).on('end', () => {
    const db = JSON.parse(s).find((d) => d.name === process.argv[1])
    process.stdout.write(db ? db.uuid : '')
  })" "$1"; }

id=$(find_id "$name")
if [ -z "$id" ]; then
  echo "Creating database $name${location:+ in $location}"
  wrangler d1 create "$name" ${location:+--location "$location"} >/dev/null
  id=$(find_id "$name")
  if [ -n "$copy_from" ]; then
    [ -n "$(find_id "$copy_from")" ] || { echo "No database $copy_from to copy from" >&2; exit 1; }
    echo "Copying database $copy_from into $name"
    dump=$(mktemp)
    # A half-made copy must not be deployed: remove it, so the next run starts the copy again.
    if ! { wrangler d1 export "$copy_from" --remote --output "$dump" &&
      wrangler d1 execute "$name" --remote --file "$dump" --yes >/dev/null; }; then
      wrangler d1 delete "$name" --skip-confirmation >/dev/null
      echo "Could not copy $copy_from into $name" >&2
      exit 1
    fi
    rm -f "$dump"
  fi
fi
[ -n "$id" ] || { echo "Could not find or create database $name" >&2; exit 1; }
# Only the first placeholder: later ones are in commented-out examples.
sed -i "0,/DATABASE_ID/s//$id/" wrangler.jsonc

if ! wrangler r2 bucket info "$bucket" >/dev/null 2>&1; then
  echo "Creating bucket $bucket${location:+ in $location}"
  wrangler r2 bucket create "$bucket" ${location:+--location "$location"} >/dev/null
fi
echo "Database and bucket ready"
