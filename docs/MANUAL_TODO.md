# NyaayOS manual TODO before any real-user launch

## Owner / hosting actions

- Choose the public domain and hosting provider. Set DNS, install a valid certificate, verify HTTP redirects to HTTPS, then explicitly confirm TLS works before uncommenting HSTS.
- Install the Nginx and systemd templates on the selected host, replace example paths/domains, run `nginx -t`, and verify the site/API routes and denial rules from an external network.
- Provision the dedicated `nyaayos` OS user and `/var/lib/nyaayos/{data,storage}` directories with restrictive ownership/modes. Keep `/etc/nyaayos/nyaayos.env` and `/etc/nyaayos/backup.env` outside the repository.
- Create a strong random `SESSION_SECRET`, set HTTPS `APP_ORIGIN`, `COOKIE_SECURE=1`, `DATA_DIR`, `STORAGE_DIR`, and `PUBLIC_DIR`. Do not reuse a development secret.
- Choose the backup age recipient and remote, install `sqlite3`, `age`, `rclone`, set the external backup environment, then perform a non-production backup/restore drill before enabling the timer.
- Install and validate only the clean deployment payload; never deploy existing database/storage data or the old archives.
- Review the listed legacy PDF filenames and remove or replace obsolete examples after an authorized content review. Their contents were not inspected.

## Security / product work still open

- Review/rotate credentials and private keys securely. `.env`, `.secrets`, and key files were not opened. The old zip archives were not inspected. Treat their contents as unknown until independently scanned and reviewed.
- Run Gitleaks over the staged files before the next local commit. The CLI is not installed in this environment; CI has a Gitleaks action. Keep the output path-only.
- Configure email verification and password reset delivery with a provider. Add hashed one-use, expiring tokens, resend throttling, and tests before enabling those flows. No email provider is configured here.
- Review consent language and retention choices with counsel; add withdrawal UI. Consent ledger, account export/delete, condition-report, and deposit APIs exist; condition/deposit screens currently run only in the development app, and the retention schedule is incomplete.
- Select and configure email/SMS providers for account verification and recovery. Condition-report agreement currently uses authenticated in-app confirmation; it does not provide OTP identity proof.
- Keep production registration disabled until all launch gates, counsel-approved policy version, and grievance contact are supplied.
- Add browser tests for the move-in/move-out report UI. The API locks after both parties confirm and stores consented, mutually scoped evidence references.
- Add scheduled deposit reminders; the current calendar-month date is informational and is not a legally approved statutory deadline. Create a real advocate submission portal that accepts advocate proposals only.
- Finish the retention job, review account-delete/shared-record retention with counsel, and lawyer-review the English/Hindi legal drafts; provide a real grievance contact.
- Complete self-service screens for condition reports, deposit clocks, consent withdrawal, data export, and account deletion; current endpoints are not yet a complete user workflow.
- Confirm/report the submission-vs-report mismatch against actual delivery requirements, and reconcile every feature claim with the security report before submission.
- Add full role/tenancy authorization-matrix tests and browser E2E (register, login, tenancy, upload, deposit, logout) when a supported browser runner is available.
- Keep payment processing, escrow, government/identity checks, legal advice, email/SMS/WhatsApp, and OAuth unavailable until providers, legal roles, and verification flows are implemented.
- Select and configure a preview host before adding deploy-to-preview credentials. No preview deploy is configured.

## Git / first push

- Git has the earlier local baseline/snapshot/repair history; current follow-up changes are partly staged and uncommitted. No remote is configured and nothing was pushed. Run Gitleaks against staged changes before the next local commit; inspect archives separately before any push.
