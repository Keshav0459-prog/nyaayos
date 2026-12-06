# Decisions

- The checked-out application is React/Vite + Express + SQLite, not the Firebase stack described in the supplied brief. Implement against the actual stack and document Firebase-only requirements as not applicable until the product migrates or a Firebase project is configured.
- Preserve existing interactive screens only in the development preview. Production builds use a separate closed pilot entry until all launch gates pass; no production user data should be accepted meanwhile.
- Keep `.env`, `oracle_key.pem`, and `.secrets` unopened and unprinted, per the user's instruction. Their safety cannot be established without a separate review/rotation.
- Do not infer successful TLS/domain deployment from repository configuration. The live server owner and DNS/domain control cannot be established from this workspace.
- Where a real provider or legal review is absent, disable the production flow. The development preview may contain clearly simulated examples.
- Do not claim payment escrow, KYC, WhatsApp automation, or AI document review exists without a real provider/backend.
- The existing Express/SQLite backend now uses its own short-lived server-signed sessions rather than trusting browser role/profile storage. Roles are read back from the user record on every request. No public API route grants admin or advocate roles; the offline CLI records and revokes sessions when an operator provisions a role.
- Session signing requires `SESSION_SECRET` with at least 32 bytes. Production startup fails without it, an HTTPS origin, a Secure cookie, native SQLite, and explicit private data/storage/public paths. The process environment supplies secrets; this checkout does not load `.env` automatically.
- Custom in-memory rate limits cover IP, account-login failures, uploads, and per-user API usage for this single-process server. Nginx overwrites forwarded client IP. The limiter is not distributed and must be replaced or backed by shared storage before horizontal scaling.
- All browser demo data and profile caches now live only in process memory. It intentionally does not survive reloads.
- Server-side PDF generation is disabled (HTTP 503) pending legal template review. Police/KYC results and advocate endorsements are not generated. Supplied Section 22F wording remains informational and needs counsel review.
# Security and deployment decisions (2026-11-28)

- The codebase remains React/Vite + Express + SQLite. It is not treated as a Firebase app.
- Production seeding is disabled; development fixtures require explicit `SEED_DEMO=1` and are fictional. Production requires native SQLite and absolute private data/storage paths.
- Cookie-authenticated state-changing requests require a matching Origin/Referer and `X-Requested-With`. Production cookies require Secure, HttpOnly, SameSite=Strict.
- Sessions carry a database token version. Logout and offline role changes increment it, revoking all existing sessions for that account.
- Privileged roles are provisioned offline through `scripts/grant-role.cjs`, never through a public API.
- Hash-chained application audit entries are tamper-evident, not cryptographically immutable against a database administrator. Legacy entries without hashes are an unverifiable boundary.
- Backups are encrypted with age and copied to an explicitly configured remote via rclone. Backup/restore has not been exercised against production data.
- HSTS stays disabled until the owner confirms that the real domain works over valid TLS.
- Payments remain a demo/self-reported ledger until a provider and compliant settlement design are selected.
- Tenancy drafts are created by administrator-approved manager accounts and assigned to an existing tenant account; the tenant confirms in-app. No invitation email or identity verification is implied. Keep this workflow test-account-only until account email verification is connected.
- Admin manager-role approval is auditable and revokes prior sessions. Advocate/admin provisioning remains restricted to the operator CLI; the admin API cannot grant those roles.
- Binary document upload currently uses bounded JSON/base64 transport for files up to 10 MB; it is a first-party API feature, but a streaming multipart transport and malware scanning remain future work. The UI/API only accept PDF, JPEG, and PNG.
- Local Vite development proxies `/api` to the loopback Express service. Browser registration/login no longer silently falls back to a mock profile when the API returns an error; demo role switching remains explicitly simulated.
- Consent, account export/anonymization, condition report, and deposit reminder endpoints exist. Report confirmation uses authenticated in-app party confirmation (no OTP delivery). Shared tenancy/ledger/condition/audit evidence can remain with uploader identity anonymized; counsel must approve retention and cleanup policy. Registration is closed in production until an explicit owner switch, approved policy version, and grievance contact are configured.
- Condition-report and deposit-reminder screens use the persistent APIs in the development app. Evidence sharing requires a separate consent action, mutual document scope, and a consent/audit record. The production UI remains closed pending all launch gates.

