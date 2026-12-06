#!/usr/bin/env bash
# Linux integration test for the ACTUAL production scripts/backup-db.sh and scripts/restore-db.sh.
# Requires: bash, sqlite3, tar, sha256sum, age, age-keygen, rclone.
set -euo pipefail
umask 077

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

bash -n "$REPO_ROOT/scripts/backup-db.sh" "$REPO_ROOT/scripts/restore-db.sh" "$REPO_ROOT/scripts/test-backup-restore.sh"
if command -v shellcheck >/dev/null 2>&1; then
  shellcheck "$REPO_ROOT/scripts/backup-db.sh" "$REPO_ROOT/scripts/restore-db.sh" "$REPO_ROOT/scripts/test-backup-restore.sh"
fi

for bin in sqlite3 tar sha256sum age age-keygen rclone; do
  command -v "$bin" >/dev/null || { echo "Missing required tool: $bin" >&2; exit 1; }
done

TEST_ROOT="$(mktemp -d)"
CREATED_ARCHIVE=""
cleanup() {
  if [[ -n "$CREATED_ARCHIVE" && -f "$CREATED_ARCHIVE" ]]; then
    rm -f "$CREATED_ARCHIVE" "$CREATED_ARCHIVE.sha256"
  fi
  rm -rf "$TEST_ROOT"
}
trap cleanup EXIT

DATA_DIR="$TEST_ROOT/data"
STORAGE_DIR="$TEST_ROOT/storage"
REMOTE_DIR="$TEST_ROOT/rclone-remote"
KEYS_DIR="$TEST_ROOT/keys"
RESTORE_DATA_DIR="$TEST_ROOT/restore-data"
RESTORE_STORAGE_DIR="$TEST_ROOT/restore-storage"

mkdir -p -m 700 "$DATA_DIR" "$STORAGE_DIR/tenancy-test-1" "$REMOTE_DIR" "$KEYS_DIR"

# 1. Seed temporary fictional SQLite DB + matching evidence file
EVIDENCE_REL="tenancy-test-1/living-room.txt"
printf 'fictional-evidence-payload-001\n' > "$STORAGE_DIR/$EVIDENCE_REL"
EVIDENCE_HASH="$(sha256sum "$STORAGE_DIR/$EVIDENCE_REL" | awk '{print $1}')"

sqlite3 "$DATA_DIR/nyaayos.sqlite3" "
  CREATE TABLE documents (id TEXT PRIMARY KEY, storagePath TEXT, fileHash TEXT);
  INSERT INTO documents (id, storagePath, fileHash) VALUES ('doc-test-1', '$EVIDENCE_REL', '$EVIDENCE_HASH');
"

# 2. Generate ephemeral age keypair (never printed)
age-keygen -o "$KEYS_DIR/primary.key" 2>/dev/null
RECIPIENT="$(age-keygen -y "$KEYS_DIR/primary.key")"
age-keygen -o "$KEYS_DIR/wrong.key" 2>/dev/null

# 3. Run ACTUAL backup-db.sh against local-filesystem rclone remote
export DATA_DIR STORAGE_DIR
export BACKUP_DIR="/var/backups/nyaayos"
export BACKUP_AGE_RECIPIENT="$RECIPIENT"
export RCLONE_CONFIG_TESTBAK_TYPE="local"
export BACKUP_REMOTE="testbak:$REMOTE_DIR"

bash "$REPO_ROOT/scripts/backup-db.sh"

REMOTE_ARCHIVE="$(find "$REMOTE_DIR" -maxdepth 1 -type f -name 'nyaayos-*.tar.gz.age' | head -n 1)"
[[ -n "$REMOTE_ARCHIVE" && -f "$REMOTE_ARCHIVE.sha256" ]] || { echo "Encrypted backup or checksum missing in local rclone remote." >&2; exit 1; }
CREATED_ARCHIVE="$BACKUP_DIR/$(basename "$REMOTE_ARCHIVE")"

# 4. Run ACTUAL restore-db.sh into empty isolated directories
export BACKUP_IDENTITY="$KEYS_DIR/primary.key"
export RESTORE_DATA_DIR RESTORE_STORAGE_DIR
bash "$REPO_ROOT/scripts/restore-db.sh" "$REMOTE_ARCHIVE"

sqlite3 "$RESTORE_DATA_DIR/nyaayos.sqlite3.restore" 'PRAGMA integrity_check;' | grep -qx 'ok'
RESTORED_HASH="$(sha256sum "$RESTORE_STORAGE_DIR/$EVIDENCE_REL" | awk '{print $1}')"
DB_HASH="$(sqlite3 "$RESTORE_DATA_DIR/nyaayos.sqlite3.restore" "SELECT fileHash FROM documents WHERE id='doc-test-1';")"
[[ "$RESTORED_HASH" == "$EVIDENCE_HASH" && "$DB_HASH" == "$EVIDENCE_HASH" ]] || { echo "Restored evidence hash mismatch." >&2; exit 1; }

# 5. Failure checks: wrong key, non-empty targets, corrupted checksum, corrupted archive, missing STORAGE_DIR
if BACKUP_IDENTITY="$KEYS_DIR/wrong.key" RESTORE_DATA_DIR="$TEST_ROOT/r-wrong-d" RESTORE_STORAGE_DIR="$TEST_ROOT/r-wrong-s" bash "$REPO_ROOT/scripts/restore-db.sh" "$REMOTE_ARCHIVE" 2>/dev/null; then
  echo "Expected wrong-key restore to fail." >&2; exit 1
fi

if bash "$REPO_ROOT/scripts/restore-db.sh" "$REMOTE_ARCHIVE" 2>/dev/null; then
  echo "Expected restore into non-empty target dirs to fail." >&2; exit 1
fi

cp "$REMOTE_ARCHIVE" "$TEST_ROOT/tampered.tar.gz.age"
printf '0000000000000000  tampered.tar.gz.age\n' > "$TEST_ROOT/tampered.tar.gz.age.sha256"
if RESTORE_DATA_DIR="$TEST_ROOT/r-badsum-d" RESTORE_STORAGE_DIR="$TEST_ROOT/r-badsum-s" bash "$REPO_ROOT/scripts/restore-db.sh" "$TEST_ROOT/tampered.tar.gz.age" 2>/dev/null; then
  echo "Expected checksum mismatch restore to fail." >&2; exit 1
fi

printf 'corrupt' >> "$TEST_ROOT/tampered.tar.gz.age"
rm -f "$TEST_ROOT/tampered.tar.gz.age.sha256"
if RESTORE_DATA_DIR="$TEST_ROOT/r-corrupt-d" RESTORE_STORAGE_DIR="$TEST_ROOT/r-corrupt-s" bash "$REPO_ROOT/scripts/restore-db.sh" "$TEST_ROOT/tampered.tar.gz.age" 2>/dev/null; then
  echo "Expected corrupted archive restore to fail." >&2; exit 1
fi

if STORAGE_DIR="$TEST_ROOT/missing-storage" bash "$REPO_ROOT/scripts/backup-db.sh" 2>/dev/null; then
  echo "Expected backup with missing STORAGE_DIR to fail." >&2; exit 1
fi

echo "Bash backup-db.sh and restore-db.sh integration test passed."
