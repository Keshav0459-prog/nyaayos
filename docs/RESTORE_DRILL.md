# Backup restore drill record

Status: **OFF-HOST PRODUCTION DRILL NOT RUN — BLOCKED-ON-OWNER**.
- **Node helper tests (`[Node helper]` in `tests/backup-restore.test.js`)**: Exercise `scripts/backup-bundle.cjs` locally on Windows; these verify helper logic only and **do not** verify the Linux Bash production scripts.
- **Linux Bash script integration test (`scripts/test-backup-restore.sh` via `.github/workflows/ci.yml` `backup-restore-linux` job)**: Configured to test the actual `scripts/backup-db.sh` and `scripts/restore-db.sh` with `sqlite3`, `age`, `shellcheck`, and a local `rclone` remote on `ubuntu-latest` (not yet executed on this Windows host).
- **Owner-run off-host drill (NOT RUN)**: A real drill is still required on the selected production-like host using `scripts/backup-db.sh` and `scripts/restore-db.sh`, encrypted off-host backup storage (`age` + `rclone`), and an operator with host access. Never copy a live database or storage directory into the repository.

## Required off-host drill record

| Field | Value |
|---|---|
| Drill date / operator | Not run |
| Environment / region | Owner to fill |
| Backup job and encrypted object identifier | Owner to fill (identifier only; no credentials) |
| Backup timestamp / SHA-256 | Owner to fill |
| Restore target and access controls | Owner to fill |
| Database integrity check (`PRAGMA integrity_check`) | Not run |
| Audit chain verification | Not run |
| Evidence-file count and hash spot checks | Not run |
| Application health and login smoke checks | Not run |
| RPO / RTO achieved | Not run |
| Failures, corrective actions, sign-off | Owner to fill |

## Procedure to execute on the approved host

1. Create new isolated restore directories (`RESTORE_DATA_DIR` and `RESTORE_STORAGE_DIR`) with `0700` permissions. Never restore over active live directories.
2. Fetch the encrypted `.tar.gz.age` bundle and `.sha256` sidecar from the off-host target and verify checksums before decryption.
3. Run `BACKUP_IDENTITY=/secure/key RESTORE_DATA_DIR=... RESTORE_STORAGE_DIR=... scripts/restore-db.sh <backup.tar.gz.age>` (verifies `manifest.sha256` for SQLite + all `STORAGE_DIR` evidence files and `PRAGMA integrity_check`).
4. Run `scripts/verify-audit-chain.cjs` against the restored database and spot-check evidence hashes.
5. Start the app with outbound access disabled and a non-public origin; verify `/api/health` and a test account login without sending email/SMS or moving money.
6. Record measured recovery time, data loss window, discrepancies, and operator sign-off above. Repeat after major schema or backup changes.
