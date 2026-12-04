#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${APP_DIR:-/opt/blih-platform}"
PLATFORM_ROOT="${PLATFORM_ROOT:-/opt/blih-platform}"
LOG_DIR="$PLATFORM_ROOT/logs"
MARKER_BEGIN="# BEGIN BLIH PLATFORM MAINTENANCE"
MARKER_END="# END BLIH PLATFORM MAINTENANCE"

install -d -m 0750 "$LOG_DIR"
chmod 0750 "$APP_DIR/scripts/backup-vps.sh" "$APP_DIR/scripts/cleanup-vps-images.sh"

tmp="$(mktemp)"
trap 'rm -f -- "$tmp"' EXIT
{
  { crontab -l 2>/dev/null || true; } | awk -v begin="$MARKER_BEGIN" -v end="$MARKER_END" '
    $0 == begin { skip=1; next }
    $0 == end { skip=0; next }
    !skip { print }
  '
  echo "$MARKER_BEGIN"
  echo "15 2 * * * APP_DIR=$APP_DIR PLATFORM_ROOT=$PLATFORM_ROOT $APP_DIR/scripts/backup-vps.sh >> $LOG_DIR/backup.log 2>&1"
  echo "15 3 * * 0 APP_DIR=$APP_DIR KEEP_RELEASES=3 $APP_DIR/scripts/cleanup-vps-images.sh >> $LOG_DIR/image-cleanup.log 2>&1"
  echo "$MARKER_END"
} > "$tmp"
crontab "$tmp"
echo "Installed daily backups and weekly scoped image cleanup."
