#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${APP_DIR:-/opt/blih-platform}"
PLATFORM_ROOT="${PLATFORM_ROOT:-/opt/blih-platform}"
BACKUP_DIR="${BACKUP_DIR:-$PLATFORM_ROOT/backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
COMPOSE_FILE="$APP_DIR/docker-compose.vps.yml"
LOCK_FILE="$PLATFORM_ROOT/.backup.lock"

cd "$APP_DIR"
install -d -m 0700 "$BACKUP_DIR"
exec 9>"$LOCK_FILE"
flock -n 9 || { echo "A backup is already running." >&2; exit 1; }

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
work_dir="$(mktemp -d "$BACKUP_DIR/.backup-$timestamp-XXXX")"
trap 'rm -rf -- "$work_dir"' EXIT

database_url="$(docker compose -f "$COMPOSE_FILE" exec -T api \
  node -e 'process.stdout.write(process.env.DATABASE_URL || "")')"
if [[ -z "$database_url" ]]; then
  echo "DATABASE_URL is missing from $APP_DIR/.env" >&2
  exit 1
fi

pg_dump --dbname="$database_url" --format=custom --no-owner --no-privileges \
  --file="$work_dir/database.dump"
pg_restore --list "$work_dir/database.dump" >/dev/null

docker compose -f "$COMPOSE_FILE" exec -T api \
  tar -C /repo/apps/api/uploads -czf - . > "$work_dir/uploads.tar.gz"
tar -tzf "$work_dir/uploads.tar.gz" >/dev/null

sha256sum "$work_dir/database.dump" "$work_dir/uploads.tar.gz" > "$work_dir/SHA256SUMS"
archive="$BACKUP_DIR/blih-platform-$timestamp.tar.gz"
tar -C "$work_dir" -czf "$archive" database.dump uploads.tar.gz SHA256SUMS
tar -tzf "$archive" >/dev/null
chmod 0600 "$archive"

find "$BACKUP_DIR" -maxdepth 1 -type f -name 'blih-platform-*.tar.gz' \
  -mtime "+$RETENTION_DAYS" -print -delete
echo "Backup created: $archive"
