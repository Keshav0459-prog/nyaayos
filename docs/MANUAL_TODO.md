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
- Install/run Gitleaks on the working tree and inspect archives with redacted output before the first push. The Gitleaks CLI is not installed in this environment; CI has a Gitleaks action.
- Configure email verification and password reset delivery with a provider. Add hashed one-use, expiring tokens, resend throttling, and tests before enabling those flows. No email provider is configured here.
- Review consent language and retention choices with counsel; add withdrawal UI. Signup/upload consent, consent ledger API, account export/delete API, condition-report API, and demo deposit API exist, but their full UI and retention schedule are not complete.
- Configure a real OTP provider before production. The current development-only response exposes a Demo code; never log it or enable it in production.
- Finish the move-in/move-out report UI and browser tests. The API locks after both parties confirm and retains create-only evidence references.
- Finish deposit-clock UI and scheduled reminders; its 30-day date is a Demo reminder, not a statutory deadline. Create a real advocate submission portal that accepts advocate proposals only.
- Finish the retention job, review account-delete/shared-record retention with counsel, and lawyer-review the English/Hindi legal drafts; provide a real grievance contact.
- Complete self-service screens for condition reports, deposit clocks, consent withdrawal, data export, and account deletion; current endpoints are not yet a complete user workflow.
- Confirm/report the submission-vs-report mismatch against actual delivery requirements, and reconcile every feature claim with the security report before submission.
- Add full role/tenancy authorization-matrix tests and browser E2E (register, login, tenancy, upload, deposit, logout) when a supported browser runner is available.
- Keep payment processing, escrow, government/identity checks, legal advice, email/SMS/WhatsApp, and OAuth marked Demo/unavailable until providers, legal roles, and verification flows are implemented.
- Select and configure a preview host before adding deploy-to-preview credentials. No preview deploy is configured.

## Git / first push

- Git is initialized with a path-only candidate inventory at `PRECOMMIT_FILES.txt`. No files are staged or committed. Review that inventory and the ignored-path rules; perform a redacted secret scan and inspect archive contents before any commit/push.
