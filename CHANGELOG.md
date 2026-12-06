# Changelog

## 2026-11-28 — Admin and property role boundaries

- Explicitly deny advocate-role accounts access to the property list; tenants/landlords remain scoped to their own properties while admins retain the administrative list.
- Added real-HTTP denials for tenant, landlord, and advocate access to admin user/audit/manager-approval routes and trusted-process-only audit/notification writes. Added property list assertions for tenant scope, advocate denial, and admin access; cross-account tests now also verify notification isolation and another landlord cannot see tenancy data.
- Corrected `docs/AUTHZ_MATRIX.md` for public versus session-bound auth routes, own-party admin tenancy reads, notifications, and trusted-process-only writes.
- Validation: `node --test tests/http-security.test.js` passed 16/16; `npm test` passed 51/51; `npm run lint` exited 0 with 91 warnings and 0 errors; `npm run typecheck` passed; `npm run build` passed (29 modules transformed); `npm run check:production-dist` passed (2 app JS assets scanned); `npm audit --audit-level=high` returned `found 0 vulnerabilities`.

## 2026-11-28 — Document scope and advocate workflow enforcement

- Corrected access checks so tenancy party means tenant or landlord; verified assigned advocates use a separate read-only case-viewer check. Advocates cannot mutate condition reports, upload party evidence, or access deposit clocks.
- Enforced document scope at both download URL generation and streaming: private is uploader-only, mutual is tenancy-party-only, and advocate-review is limited to the assigned verified advocate (plus the uploader). Document listing uses the same role/scope contract.
- Added HTTP regression tests for each scope, download and stream, unauthorized same-tenancy access, advocate read-only boundaries, and unverified advocate denial.
- Validation: `node --test tests/http-security.test.js` passed 15/15; `npm test` passed 50/50; `npm run lint` exited 0 with 91 warnings and 0 errors; `npm run typecheck` passed; `npm run build` passed (29 modules transformed); `npm run check:production-dist` passed (2 app JS assets scanned); `npm audit --audit-level=high` returned `found 0 vulnerabilities`.

## 2026-11-28 — Verified advocate access enforcement

- Found `/api/tenancies` exposed minimal unassigned-tenancy metadata to any account whose role field was `advocate`, without requiring verified-advocate status. Added an explicit verified-status check, matching the advocate queue's existing policy.
- Added real-HTTP cases for unverified denial on tenancy and queue routes, verified assigned-case detail access, and exact minimal fields for unassigned records. Updated the direct-handler fixture to represent a verified advocate.
- Validation: `node --test tests/http-security.test.js` passed 14/14; `npm test` passed 49/49; `npm run lint` exited 0 with 91 warnings and 0 errors; `npm run typecheck` passed; `npm run build` passed (29 modules transformed); `npm run check:production-dist` passed (2 app JS assets scanned); `npm audit --audit-level=high` returned `found 0 vulnerabilities`.

## 2026-11-28 — Cross-tenant HTTP authorization checks

- Added isolated tenant A/tenant B requests covering tenancy lists; rent, document, condition-report and comparison reads; deposit-clock reads; rent/report/evidence/confirmation/deposit mutations; secure-download URL; document scope/delete; and deduction response. The test checks both denied responses and that denied caller-supplied IDs leave the underlying records intact.
- Updated the authorization matrix and launch status. This closes several tenant-to-tenant cases, but the complete role-by-role matrix is still a gate.
- Validation: `node --test tests/http-security.test.js` passed 13/13; `npm test` passed 48/48; `npm run lint` exited 0 with 91 warnings and 0 errors; `npm run typecheck` passed; `npm run build` passed (29 modules transformed); `npm run check:production-dist` passed (2 app JS assets scanned); `npm audit --audit-level=high` returned `found 0 vulnerabilities`.

## 2026-11-28 — Real-HTTP anonymous authorization baseline

- Added an Express route-table-driven Supertest case that sends an actual HTTP request to every registered protected API route and asserts anonymous callers receive 401. Public health/login/register/Google/logout routes are excluded; `/api/auth/me` remains protected.
- Updated the authorization matrix to record this exact coverage and corrected the properties row: admins receive the all-properties list, while other authenticated roles are scoped to their own records.
- Validation: `node --test tests/http-security.test.js` passed 12/12; `npm test` passed 47/47; `npm run lint` exited 0 with 91 warnings and 0 errors; `npm run typecheck` passed; `npm run build` passed (29 modules transformed); `npm run check:production-dist` passed (2 app JS assets scanned); `npm audit --audit-level=high` returned `found 0 vulnerabilities`. The complete role-by-role authorization matrix remains a launch gate.

## 2026-11-28 — Allowlisted deployment bundle

- Added a platform-independent bundle builder with an explicit allowlist for `dist/`, server runtime files, package manifests, and deployment templates. Output must be outside the source tree; existing output is never overwritten. Symlink inputs are rejected.
- Added a file-list regression test with fake secret/database/storage/test/docs files in a temporary fixture; only the expected 20 paths were copied. Reworked the Windows ZIP wrapper to package this exact staged directory.
- Ran the real PowerShell packaging path after `npm run build`, then inspected the ZIP entry names: 20 allowlisted paths and no `.env*`, PEM, `.secrets`, DB, storage, tests, docs, `.git`, or `node_modules` entries. The new test is part of `npm test`; CI now runs the production-dist scan after build.
- Validation: `npm test` passed 46/46; `npm run lint` exited 0 with 91 warnings and 0 errors; typecheck/build/production-dist check passed; `npm audit --audit-level=high` returned `found 0 vulnerabilities`.
- Follow-up scan on Nginx, deploy templates, shell/PowerShell/CJS scripts, package/CI/CSS config, docs, and public legal assets found no exact matches for the previously catalogued corruption spellings (`powereb`, `Recorb`, `heaber`, `useHtate`, `onHubmit`, `TENdNCIES`, `dpartment`, `eilla`, `eacant`, `isdbsolute`, or `req.boby` variants). This pattern search is a targeted screen, not proof that every non-JS file is correct; English/Hindi legal wording still needs human translator and counsel review.
- Live-host installation, TLS, and restore checks remain separate launch gates.

## 2026-11-28 — Manager approvals and admin audit console

- Replaced the fabricated admin dashboard, hard-coded user/tenancy counts, mock advocate applications, and local audit logs with API-backed manager requests, a minimal user list, and recent audit events with SQLite hash verification.
- Added audited admin approve/reject actions for pending manager requests. Approval binds the landlord role and approved manager state, increments the session token version, and requires the account to sign in again. Admin role grant requests require the separate operator process.
- Corrected the corrupted `ROLE_CHdNGED` audit action to `ROLE_CHANGED` and added it to `CORRUPTION_FIXES.md`.
- Validation: `npm test` passed 45/45; `npm run lint` exited 0 with 91 warnings and 0 errors; typecheck/build/production-bundle check passed; `npm audit --audit-level=high` returned `found 0 vulnerabilities`.
- Manager onboarding is still test-account-only until account email verification is configured. Legacy audit rows can leave chain verification incomplete.

## 2026-11-28 — Persistent tenancy invitations

- Replaced the simulated collaboration invite form with an API-backed list of tenancy drafts. Email and OTP delivery are explicitly absent.
- Rebuilt the tenancy wizard around the signed-in approved manager's properties and an existing tenant account. The server binds owner/property/tenant identity from records, stores monetary terms in paise, and creates a persisted in-app review item; the tenant can confirm the draft through an authenticated route. Confirmation is audited and not described as a signed agreement.
- Deleted the disconnected wizard that used fabricated default property and party data. The workflow remains blocked for real users until email verification and all launch gates are operational.
- Added HTTP coverage for approved-manager authorization, property ownership, tenant confirmation, and rejection of another tenant.
- Validation: `npm test` passed 44/44; `npm run lint` exited 0 with 94 warnings and 0 errors; typecheck, build, and `npm audit --audit-level=high` passed (`found 0 vulnerabilities`).

## 2026-11-28 — Account privacy controls

- Added an authenticated Privacy & Data screen for consent history/withdrawal, JSON account export, and password-confirmed account deletion. The screen uses the shared API client for CSRF headers and clear 401/403/429 handling.
- Exported document metadata now excludes internal storage paths and uploader identifiers.
- Added real-HTTP tests for listing/withdrawing consent, export, deletion/session invalidation, and exported metadata field filtering.
- Validation: `npm test` passed 44/44; `npm run lint` exited 0 with 102 warnings and 0 errors; `npm run typecheck` passed; `npm run build` passed; `npm audit --audit-level=high` returned `found 0 vulnerabilities`.
- Hindi parity for the new screen, browser E2E, legal retention approval, and production access remain launch gates.

## 2026-11-28 — Integer-paise persistence

- Migrated tenancy rent/deposit/maintenance, property rent/deposit, and rent-ledger SQLite storage to integer paise. Existing rupee-valued columns are backfilled with `ROUND(value * 100)` and dropped; JSON fallback data is normalized and strips the old rupee keys.
- API tenancy/property views and rent records expose paise fields only. Dashboard and ledger displays format paise values without reading legacy rupee response fields.
- Added a migration regression test covering backfill values and removal of every legacy money column.
- Validation: `npm test` passed 42/42; `npm run lint` exited 0 with 103 warnings and 0 errors; `npm run typecheck` passed; `npm run build` passed (29 modules transformed); `npm run check:production-dist` passed; `npm audit --audit-level=high` returned `found 0 vulnerabilities`.
- SQLite migration rounds historic decimal rupees to the nearest paise; review against business records before applying to production data. Payment processing/escrow remain unavailable. No remote was configured and nothing was pushed.

## 2026-11-28 — Persisted rent ledger and advocate review

- Aligned property registration and listing with the authenticated API, CSRF header, server-authoritative owner identity, and audit log. Failed network requests no longer appear as successful local property saves; ownership evidence is clearly unavailable instead of showing a fake attachment success.
- Connected the development rent-entry and ledger screens to the authenticated Express API; ledger creation requires explicit sharing consent, is stored in integer paise, emits an audit entry, and notifies the other tenancy party as self-reported. No acknowledgement, proof, payment transfer, or receipt is fabricated by the dashboard.
- Advocate queue review now records review notes without activating a tenancy or asserting legal enforceability. Fixed the corresponding stale lifecycle assertion.
- Removed silent local draft fallback from browser tenancy API calls. API rejection now surfaces to the user, empty tenancy API results stay empty, and a tenant dashboard without a tenancy no longer fabricates a lease. The existing landlord-led wizard still does not match the tenant-led API contract and remains a launch blocker.
- Validation at that earlier workflow checkpoint: `npm test` passed 40/40; `npm run lint` exited 0 with 104 warnings and 0 errors; `npm run typecheck` passed; `npm run build` passed; `npm run check:production-dist` passed; `npm audit --audit-level=high` returned `found 0 vulnerabilities`; `node --check` passed for every `server/*.js` file. `npm run audit:identifiers` scanned 60 files (1,670 identifiers; 171 singleton candidates; 35 near-common candidates), which still needs manual review. Browser E2E could not be completed because the browser window became minimized and reported concurrent user input. Gitleaks is unavailable in this shell, so the current staged/worktree changes remain unscanned and uncommitted.

## 2026-11-28 — Persistent condition and deposit workflows

- Added condition-report and deposit-reminder screens in the development app; both load and mutate tenancy data through authenticated API routes rather than local preview state.
- Replaced the tenancy dossier's corrupted property names and fabricated verification document rows with API-loaded tenancy/document details and honest empty states.
- Condition reports now support room notes, meter readings, inventory, document-evidence linking and two-party confirmation. Evidence linking requires explicit consent and mutually scoped documents; acceptance is recorded in the consent ledger and audit chain.
- Deposit UI supports calendar-month reminders, integer-paise deduction proposals, and tenant per-line accept/contest. The service reports actionable 401/403/429 messages and sends the CSRF header for mutations.
- Added API client tests and Supertest end-to-end persistence coverage for tenancy evidence upload/linking consent, condition reports, two-party confirmation, deposit deductions, calendar-month clamping, and consent behavior.
- Validation at that earlier checkpoint: `npm run lint` exit 0 (118 warnings); `npm run typecheck` passed; `npm test` passed 35/35; server `node --check` passed; `npm run build` passed; `npm run check:production-dist` passed; `npm audit --audit-level=high` found 0 vulnerabilities. Vite served all four modified dev-only modules with HTTP 200. Production remains a closed gate page; these screens are dev-only until the launch gates are resolved.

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

- The clean source archive is the pre-hardening baseline: it has no Express `server/auth.js` and its test suite passes 21/21. The earlier 22-test and 25-test entries are later historical checkpoints; the post-corruption snapshot passed 27/27 before the owner-decision HTTP tests increased the current total to 30/30.
- Repaired parser/API/property typos, SQLite field and method names, UI hook/form names, and JPEG SOI/SOS/EOI marker corruption. Added a JPEG EXIF-stripping regression assertion.
- `node --check`: all 4 `server/*.js` files passed. `npm run typecheck`: passed with TypeScript 5.8.3 and Express/Node typings. `npm run build`: passed.
- ESLint with `no-undef`, `no-unused-vars`, and `import/no-unresolved`: 0 errors, 126 warnings (mostly unused imports/variables and one hook dependency). Lint is not warning-free.
- `npm audit --audit-level=high`: 0 vulnerabilities. The path-only Gitleaks scans of the staged baseline and snapshot files found no paths; the later repair commit is `acdb124`.
- Local history contains `fd47ba9 clean baseline`, `acd67af corrupted snapshot`, and `acdb124 repair: corruption fixes`; no remote is configured and nothing was pushed.
## 2026-11-28 — Owner decisions and HTTP verification

- Advocate tenancy lists now minimise unassigned records to type, city, and status; full details remain visible for cases assigned to that advocate.
- Removed the unenforced `expiresAt` claim from session-authorized document download URLs. The stream endpoint continues to enforce session and tenancy-party checks.
- Account deletion retains documents referenced by condition-report evidence, anonymises uploader and report/evidence creator identifiers, and deletes other documents uploaded by the account. The privacy draft describes this retention; qualified counsel must confirm the policy.
- Replaced fixed test password fixtures with per-run `crypto.randomBytes` values and added Supertest coverage over real Express HTTP middleware, including Origin/CSRF rejection, anonymous API access, proxy IP resolution, and response headers.
- Verification: `node --check` all `server/*.js` passed; `npm run typecheck` passed; `npm test` passed 30/30; `npm run build` passed; `npm audit --audit-level=high` returned `found 0 vulnerabilities`; ESLint returned 0 errors and 126 warnings.
- Non-JS scan reviewed 36 files and reported 21 candidates. Each hit was reviewed; all were expected historical examples or valid tokens/commands. The English/Hindi legal text remains flagged for human legal and language review.
- Follow-up changes are staged but not committed because Gitleaks is not installed and the official binary download failed DNS resolution (`No such host is known.`). No remote was configured and nothing was pushed.

## Unreleased — Security and operational hardening

- Production now fails closed without `COOKIE_SECURE=1`, HTTPS `APP_ORIGIN`, a 32-byte `SESSION_SECRET`, and native SQLite; demo seeding is opt-in and disabled in production.
- Added state-changing request Origin/Referer and custom-header checks, proxy XFF overwrite guidance, login failure throttling, audit events, session-version revocation, and offline role provisioning.
- Added audit hash chaining/verifier, private SQLite backup/restore scripts, systemd service/timer templates, sensitive-artifact path-only inventory, and a path-only precommit inventory.
- Replaced the old placeholder Nginx config with HTTP-to-HTTPS and TLS template; HSTS remains commented pending owner TLS confirmation.
- Implemented authenticated server-side PDF/JPEG/PNG uploads with a 10 MB cap, signature checks, random storage names, server hashes, attachment downloads, and JPEG/PNG metadata stripping. Video and malware scanning remain unsupported.
- Added English/Hindi draft privacy, terms, disclaimer, and grievance pages with a language selector, lawyer-review notices, and a locale parity test. The app-wide language switch and final grievance contact remain open.
- Added consent records/withdrawal, account JSON export and password-confirmed anonymization/deletion APIs, plus party-scoped condition-report/OTP/evidence and demo deposit-clock/deduction APIs. Full UI, delivery providers, and retention schedule remain open; evidence-linked documents are retained with uploader identifiers anonymised, pending counsel confirmation.
- Added a Vite `/api` proxy to the Express loopback API and removed browser-side mock registration/login fallback when the API responds with an error. Local full-stack auth now requires a running API and session secret.

## 2026-11-28 — Production pilot gates and build isolation

- Split the Vite entry into development-preview and production chunks. The production entry is a closed pilot notice while gates remain open; simulated screens are excluded from the production asset graph.
- Production account registration now returns 503 unless the owner has approved and configured the collection switch, policy version and grievance contact.
- Production startup checks the supported Node floor, refuses demo seeding, and requires explicit private storage and secure session/origin settings.
- Removed condition-report OTP generation; both tenancy parties confirm through their authenticated sessions. Disabled server-side PDF generation pending legal review of templates.
- Corrected deposit reminder wording and calendar-month date calculation; it is informational and transfers no funds.
- Added `docs/LAUNCH_GATES.md`, `docs/AUTHZ_MATRIX.md` and `docs/RESTORE_DRILL.md`. Owner-only deployment, counsel, provider, restore, authorization coverage, currency migration and browser E2E gates remain blocked.
- Validation: `node --check` on server JavaScript passed; ESLint 0 errors (125 warnings); TypeScript checker passed; 31/31 tests passed; production build passed and emitted four assets; `npm run check:production-dist` passed; full `dist` JS/HTML/CSS scan had no mock/demo/simulate/test-data matches; `npm audit --audit-level=high` found 0 vulnerabilities. Build still has 32.99 kB CSS and 142.92 kB React vendor chunk. Browser E2E and off-host restore were not run.

