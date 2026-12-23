#!/usr/bin/env bash
# Makes a full copy of the database that you keep outside Neon.
# Usage: BACKUP_DATABASE_URL="postgresql://..." ./scripts/backup.sh
# Use Neon's DIRECT (not pooled) connection string: the host has no "-pooler" in it.
# Needs pg_dump, at the same major version as your Neon database (or newer).
set -euo pipefail

URL="${BACKUP_DATABASE_URL:-${DATABASE_URL:-}}"
[ -n "$URL" ] || { echo "Set BACKUP_DATABASE_URL (or DATABASE_URL)"; exit 1; }
DIR="${BACKUP_DIR:-backups}"
KEEP="${BACKUP_KEEP:-14}"

mkdir -p "$DIR"
FILE="$DIR/bookswap-$(date -u +%Y-%m-%d-%H%M).dump"
pg_dump --format=custom --no-owner --no-privileges --dbname="$URL" --file="$FILE"
echo "Saved $FILE ($(du -h "$FILE" | cut -f1))"

# Keep only the newest $KEEP copies
ls -1t "$DIR"/bookswap-*.dump | tail -n +"$((KEEP + 1))" | xargs -r rm --
