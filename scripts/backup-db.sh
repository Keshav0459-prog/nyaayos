#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${DATA_DIR:?Set DATA_DIR to the private SQLite data directory}"
: "${STORAGE_DIR:?Set STORAGE_DIR to the private evidence storage directory}"
: "${BACKUP_DIR:?Set BACKUP_DIR to a private local backup directory}"
: "${BACKUP_AGE_RECIPIENT:?Set BACKUP_AGE_RECIPIENT to the organization age recipient}"
: "${BACKUP_REMOTE:?Set BACKUP_REMOTE to an encrypted remote destination, e.g. r2:nyaayos-backups}"
[[ "$BACKUP_DIR" == "/var/backups/nyaayos" ]] || { echo 'BACKUP_DIR must be /var/backups/nyaayos.' >&2; exit 2; }
[[ -d "$STORAGE_DIR" ]] || { echo 'STORAGE_DIR does not exist.' >&2; exit 2; }

command -v sqlite3 >/dev/null
command -v tar >/dev/null
command -v sha256sum >/dev/null
command -v age >/dev/null
command -v rclone >/dev/null

mkdir -p -m 700 "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
stage_dir="$tmp_dir/stage"
mkdir -p -m 700 "$stage_dir/storage"

# 1. Consistent SQLite online snapshot + integrity check
sqlite3 "$DATA_DIR/nyaayos.sqlite3" ".backup '$stage_dir/nyaayos.sqlite3'"
sqlite3 "$stage_dir/nyaayos.sqlite3" 'PRAGMA integrity_check;' | grep -qx 'ok'

# 2. Copy evidence files from STORAGE_DIR preserving relative paths
if [[ -n "$(find "$STORAGE_DIR" -mindepth 1 -maxdepth 1 -print -quit)" ]]; then
  cp -a "$STORAGE_DIR/." "$stage_dir/storage/"
fi

# 3. Generate SHA-256 manifest for SQLite snapshot and all evidence files
(cd "$stage_dir" && find . -type f ! -name 'manifest.sha256' -print0 | sort -z | xargs -0 sha256sum > manifest.sha256)

# 4. Bundle into compressed tar, verify archive, encrypt before off-host transfer
bundle_tar="$tmp_dir/nyaayos-$stamp.tar.gz"
tar -C "$stage_dir" -czf "$bundle_tar" .
gzip -t "$bundle_tar"

encrypted_file="$BACKUP_DIR/nyaayos-$stamp.tar.gz.age"
age -r "$BACKUP_AGE_RECIPIENT" "$bundle_tar" > "$encrypted_file"
chmod 600 "$encrypted_file"
(cd "$BACKUP_DIR" && sha256sum "$(basename "$encrypted_file")" > "$(basename "$encrypted_file").sha256")
chmod 600 "$encrypted_file.sha256"

rclone copy "$encrypted_file" "$BACKUP_REMOTE"
rclone copy "$encrypted_file.sha256" "$BACKUP_REMOTE"
find "$BACKUP_DIR" -type f \( -name 'nyaayos-*.tar.gz.age' -o -name 'nyaayos-*.tar.gz.age.sha256' \) -mtime +30 -delete
