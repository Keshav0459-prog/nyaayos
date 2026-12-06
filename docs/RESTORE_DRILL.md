# Backup restore drill record

Status: **NOT RUN — BLOCKED-ON-OWNER**. A real drill needs the selected production-like host, encrypted off-host backup target, and an operator with access. Do not copy a live database or storage directory into the repository.

## Required record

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

1. Create a new isolated restore directory with production-equivalent filesystem permissions. Never restore over the active data directory.
2. Select an encrypted backup from the off-host target and verify its authenticated checksum before decryption.
3. Restore database and evidence files. Keep keys outside the application bundle and repository.
4. Run SQLite `PRAGMA integrity_check`, `scripts/verify-audit-chain.cjs`, and compare recorded evidence hashes.
5. Start the app with outbound access disabled and a non-public origin; verify health and a test account login without sending email/SMS or moving money.
6. Record measured recovery time, data loss window, discrepancies, and operator sign-off above. Repeat after major schema or backup changes.
