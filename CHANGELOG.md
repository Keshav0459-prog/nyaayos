# Changelog

## 2026-11-28 — Phase 0 audit

- Added `AUDIT.md` documenting the actual SQLite data model, API access, client storage, role/status writes, environment references, rendering surfaces, and simulated claims.
- Added `DECISIONS.md` to record the stack mismatch and safe implementation assumptions.
- Existing baseline verification: `npm run build` passed; `npm test` passed (22 tests). No lint script is configured yet.
- Findings: the current API is unauthenticated and does not enforce role/ownership. The next phase must address these critical issues before adding product flows.

## 2026-11-28 — Phase 1 security baseline

- Added an app-wide demo notice so simulated records, payments, escrow, KYC, and advocate review are not presented as live services.
- Replaced the error boundary's stack/message display and removed exception logging from the browser console.
- Disabled production source maps and removed remote Google Fonts so the frontend can use a self-only content policy.
- Updated the Nginx example with restrictive response headers, disabled directory listing/server version, and denied hidden credential/repository files and common archive/key extensions.
- Added `SECURITY.md`, a no-value `SESSION_SECRET` placeholder in `.env.example`, and a GitHub Actions CI workflow.
- Domain ownership, certificate issuance, redirect, and HSTS remain deployment tasks because the real domain and server access are not available from this workspace.
- Verification: production build passed; existing tests passed (22). Production source maps are absent.

## 2026-11-28 — Phase 2 API and demo-flow hardening

- Added server-side scrypt password hashing and 30-minute HMAC-signed sessions in HttpOnly, SameSite cookies. Registration always creates a tenant account; a landlord/agent request is recorded as pending. Advocate/admin self-registration is rejected. Google sign-in is disabled until a provider verifies tokens.
- Required a valid session for all non-auth API routes, bound reads and writes to the authenticated user/tenancy, restricted property creation to approved managers, verified advocate review to assigned cases, and blocked client-created notifications/audit events.
- Added input allowlists, field limits, rate limits per IP and authenticated uid, generic API errors, restrictive security headers, and loopback-only API binding.
- Replaced browser localStorage profile/business/audit caches with in-memory demo storage. API session profile is reloaded from the HttpOnly cookie.
- Marked the site, sample PDFs, receipts, advocate workspace, admin workspace, and invitations as demos. Removed false police/UIDAI verification and fabricated advocate approval text from new PDFs. Added the supplied Section 22F summary to relevant draft copy.
- Removed the old API smoke-test script that printed full registration/payment/database responses and no longer matched the authenticated API.
- Added API auth/ownership tests and password/session tests; updated signup tests for tenant-first privileges.
- Pinned direct dependency versions, updated Vite and Express to audited versions, added ESLint and Dependabot. Removed external Google Fonts. `npm audit --audit-level=high` reports zero vulnerabilities.
- Verification: `npm run lint -- --quiet` passed; `npm test` passed (25 tests); `npm run build` passed; source maps absent; `npm audit --audit-level=high` passed. ESLint still reports existing unused-variable/hook dependency warnings in non-quiet mode.
- Not implemented in this phase: Firebase rules/functions/App Check, payment checkout/webhook, real Google OAuth, domain/TLS deployment, advocate/admin provisioning, consent/legal-policy pages, account export/deletion, retention/evidence workflow, Hindi i18n, and preview deployment. See `SECURITY_REPORT.md`.

## 2026-11-28 — Corruption repair verification

- The clean source archive is the pre-hardening baseline: it has no Express `server/auth.js` and its test suite passes 21/21. The earlier 22-test and 25-test entries are later historical checkpoints; the current repaired checkout passes 27/27.
- Repaired parser/API/property typos, SQLite field and method names, UI hook/form names, and JPEG SOI/SOS/EOI marker corruption. Added a JPEG EXIF-stripping regression assertion.
- `node --check`: all 4 `server/*.js` files passed. `npm run typecheck`: passed with TypeScript 5.8.3 and Express/Node typings. `npm run build`: passed.
- ESLint with `no-undef`, `no-unused-vars`, and `import/no-unresolved`: 0 errors, 126 warnings (mostly unused imports/variables and one hook dependency). Lint is not warning-free.
- `npm audit --audit-level=high`: 0 vulnerabilities. The required path-only Gitleaks scans of the staged baseline and snapshot files found no paths; current repair edits remain unstaged and uncommitted.
- Two local commits exist (`fd47ba9 clean baseline`, `acd67af corrupted snapshot`); no remote is configured and nothing was pushed.
# Unreleased security and operational hardening

- Production now fails closed without `COOKIE_SECURE=1`, HTTPS `APP_ORIGIN`, a 32-byte `SESSION_SECRET`, and native SQLite; demo seeding is opt-in and disabled in production.
- Added state-changing request Origin/Referer and custom-header checks, proxy XFF overwrite guidance, login failure throttling, audit events, session-version revocation, and offline role provisioning.
- Added audit hash chaining/verifier, private SQLite backup/restore scripts, systemd service/timer templates, sensitive-artifact path-only inventory, and a path-only precommit inventory. No files have been staged or committed.
- Replaced the old placeholder Nginx config with HTTP-to-HTTPS and TLS template; HSTS remains commented pending owner TLS confirmation.
- Implemented authenticated server-side PDF/JPEG/PNG uploads with a 10 MB cap, signature checks, random storage names, server hashes, attachment downloads, and JPEG/PNG metadata stripping. Video and malware scanning remain unsupported.
- Added English/Hindi draft privacy, terms, disclaimer, and grievance pages with a language selector, lawyer-review notices, and a locale parity test. The app-wide language switch and final grievance contact remain open.
- Added consent records/withdrawal, account JSON export and password-confirmed anonymization/deletion APIs, plus party-scoped condition-report/OTP/evidence and demo deposit-clock/deduction APIs. Full UI, delivery providers, retention schedule, and legal retention decisions remain open.
- Added a Vite `/api` proxy to the Express loopback API and removed browser-side mock registration/login fallback when the API responds with an error. Local full-stack auth now requires a running API and session secret.

