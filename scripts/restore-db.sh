#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${BACKUP_IDENTITY:?Set BACKUP_IDENTITY to a private age identity file}"
: "${DATA_DIR:?Set DATA_DIR to the private SQLite data directory}"
archive="${1:?Usage: BACKUP_IDENTITY=/secure/key DATA_DIR=/var/lib/nyaayos/data restore-db.sh <backup.sqlite3.gz.age>}"
command -v age >/dev/null
tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT
age -d -i "$BACKUP_IDENTITY" "$archive" | gzip -dc > "$tmp_dir/restore.sqlite3"
sqlite3 "$tmp_dir/restore.sqlite3" 'PRAGMA integrity_check;' | grep -qx 'ok'
mkdir -p -m 700 "$DATA_DIR"
install -m 600 "$tmp_dir/restore.sqlite3" "$DATA_DIR/nyaayos.sqlite3.restore"
echo 'Verified restore snapshot created. Stop the API and review before replacing the active database.'
