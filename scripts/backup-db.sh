#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${DATA_DIR:?Set DATA_DIR to the private SQLite data directory}"
: "${BACKUP_DIR:?Set BACKUP_DIR to a private local backup directory}"
: "${BACKUP_AGE_RECIPIENT:?Set BACKUP_AGE_RECIPIENT to the organization's age recipient}"
: "${BACKUP_REMOTE:?Set BACKUP_REMOTE to an encrypted remote destination, e.g. r2:nyaayos-backups}"
[[ "$BACKUP_DIR" == "/var/backups/nyaayos" ]] || { echo 'BACKUP_DIR must be /var/backups/nyaayos.' >&2; exit 2; }
command -v sqlite3 >/dev/null
command -v age >/dev/null
command -v rclone >/dev/null
mkdir -p -m 700 "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
snapshot="$tmp_dir/nyaayos-$stamp.sqlite3"
sqlite3 "$DATA_DIR/nyaayos.sqlite3" ".backup '$snapshot'"
sqlite3 "$snapshot" 'PRAGMA integrity_check;' | grep -qx 'ok'
gzip -9 "$snapshot"
age -r "$BACKUP_AGE_RECIPIENT" "$snapshot.gz" > "$BACKUP_DIR/nyaayos-$stamp.sqlite3.gz.age"
chmod 600 "$BACKUP_DIR/nyaayos-$stamp.sqlite3.gz.age"
rclone copy "$BACKUP_DIR/nyaayos-$stamp.sqlite3.gz.age" "$BACKUP_REMOTE"
find "$BACKUP_DIR" -type f -name 'nyaayos-*.sqlite3.gz.age' -mtime +30 -delete
