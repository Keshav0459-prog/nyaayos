#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${BACKUP_IDENTITY:?Set BACKUP_IDENTITY to a private age identity file}"
: "${RESTORE_DATA_DIR:?Set RESTORE_DATA_DIR to a new isolated data directory}"
: "${RESTORE_STORAGE_DIR:?Set RESTORE_STORAGE_DIR to a new isolated storage directory}"
archive="${1:?Usage: BACKUP_IDENTITY=/secure/key RESTORE_DATA_DIR=/tmp/restore-data RESTORE_STORAGE_DIR=/tmp/restore-storage restore-db.sh <backup.tar.gz.age>}"

command -v age >/dev/null
command -v tar >/dev/null
command -v sha256sum >/dev/null
command -v sqlite3 >/dev/null

if [[ -e "$RESTORE_DATA_DIR/nyaayos.sqlite3" || -e "$RESTORE_DATA_DIR/nyaayos.sqlite3.restore" ]]; then
  echo 'Refusing to overwrite an existing database in RESTORE_DATA_DIR.' >&2
  exit 2
fi
if [[ -d "$RESTORE_STORAGE_DIR" && -n "$(find "$RESTORE_STORAGE_DIR" -mindepth 1 -maxdepth 1 -print -quit)" ]]; then
  echo 'Refusing to overwrite non-empty RESTORE_STORAGE_DIR.' >&2
  exit 2
fi

if [[ -f "$archive.sha256" ]]; then
  (cd "$(dirname "$archive")" && sha256sum -c "$(basename "$archive").sha256")
fi

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

extract_dir="$tmp_dir/extracted"
mkdir -p -m 700 "$extract_dir"
age -d -i "$BACKUP_IDENTITY" "$archive" | tar -C "$extract_dir" -xzf -

(cd "$extract_dir" && sha256sum -c manifest.sha256)
sqlite3 "$extract_dir/nyaayos.sqlite3" 'PRAGMA integrity_check;' | grep -qx 'ok'

mkdir -p -m 700 "$RESTORE_DATA_DIR" "$RESTORE_STORAGE_DIR"
install -m 600 "$extract_dir/nyaayos.sqlite3" "$RESTORE_DATA_DIR/nyaayos.sqlite3.restore"
if [[ -n "$(find "$extract_dir/storage" -mindepth 1 -maxdepth 1 -print -quit)" ]]; then
  cp -a "$extract_dir/storage/." "$RESTORE_STORAGE_DIR/"
fi
chmod -R u=rwX,go= "$RESTORE_STORAGE_DIR"
echo 'Verified SQLite and evidence restore created in isolated directories. Review integrity before switching live paths.'
