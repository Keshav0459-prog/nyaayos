# NyaayOS security report

## Follow-up implementation status (2026-11-28)

- Production demo seed: disabled. Development fixture seed requires `SEED_DEMO=1`. Production requires native SQLite, an absolute private DATA_DIR/STORAGE_DIR, HTTPS APP_ORIGIN, COOKIE_SECURE=1, and a 32-byte SESSION_SECRET.
- CSRF: state-changing API requests require same-origin Origin/Referer and `X-Requested-With`; Vite client adds the header to same-origin mutations. Nginx overwrites X-Forwarded-For with `$remote_addr`; only one trusted proxy hop is configured.
- Sessions: database token version invalidates all sessions on logout and role update. Role changes use an offline CLI. Role grants have an audit event.
- Audit chain: new SQLite and JSON audit events carry previous-entry and SHA-256 hashes. Existing SQLite audit rows without hashes form a legacy boundary; the verifier reports this rather than claiming full integrity.
- Backups/deployment: encrypted SQLite snapshot and restore scripts, systemd service/timer, and TLS Nginx template were added. HSTS remains commented pending TLS confirmation. These templates are not installed or exercised on a live server.
- Sensitive artifact inventory is filenames only; `.env`, `oracle_key.pem`, `.secrets`, and old PDFs were not opened. Two local commits were created; no remote is configured. Current repair changes remain unstaged and uncommitted.
- Authenticated PDF/JPEG/PNG upload, condition-report API, demo deposit-clock API, consent ledger/API, account export/delete API, and bilingual legal drafts are implemented in part. Condition/deposit UI, production OTP delivery, retention, advocate submission portal, full app-wide Hindi localization, complete authorization matrix, and browser E2E remain incomplete. Payments and provider integrations remain demo.

Assessment date: 2026-11-28. Scope is the current React/Vite + Express/SQLite checkout under `C:\nyaayos`. This application is not currently a Firebase application. Findings below reflect source/configuration review and the checks listed at the end; they are not a production penetration test.

## Findings and changes

| Severity | Finding | Change / status |
|---|---|---|
| Critical | API data routes accepted anonymous requests and caller-selected user/tenancy IDs. | Fixed in this checkout: non-auth routes require a server-signed session, and tenancy/document/payment reads/writes are scoped to the session user and tenancy parties. |
| Critical | Login issued predictable synthetic tokens; registration/Google flows trusted client-selected identities and roles. | Fixed for the Express API: passwords use scrypt, sessions use HMAC-SHA256, roles are loaded from the server user record, new users are tenants, manager access is pending, advocate/admin role requests are rejected, and Google sign-in returns unavailable until a provider verifies identity. |
| Critical | Advocate approval and status changes were reachable without trusted role/ownership checks. | Fixed in API routes: approval requires an assigned, verified advocate; status is not accepted from tenancy creation; notifications/audit writes are blocked to clients. No advocate/admin provisioning mechanism exists yet. |
| High | Document download/listing endpoints exposed files by name and returned non-signed “secure” links. | Fixed in API: vault listing is disabled; file access requires a known document ID and tenancy-party session; only registered storage paths are streamed; generated file names are random. |
| High | Client-supplied document fields could mark files verified or inject scope/ownership metadata. | Fixed in API: authenticated PDF/JPEG/PNG uploads require matching magic bytes and per-tenancy party access, are limited to 10 MB, stored under random names, hashed server-side, stripped of common image metadata, and streamed as attachments. Malware scanning and video uploads are not implemented. |
| High | Rent/payment records could be written with caller-selected tenant, landlord, or verified status. | Fixed for the manual ledger API: only the tenancy tenant can add a self-reported entry; amount/status/party are server-bound; it is not a payment processor or escrow. |
| High | User profile and business data, including contact and tenancy details, were persisted in localStorage. | Fixed in this checkout: demo state uses in-memory storage and disappears on reload; session profile is read through an HttpOnly cookie. Existing browser storage on users’ devices is not remotely cleared. |
| High | Sample PDFs/UI claimed government, UIDAI, payment, advocate, and audit verification that did not occur. | Fixed for newly generated PDFs and main visible screens: samples are watermarked as demo/unverified; fabricated police/KYC and advocate endorsements were removed; payment samples say not verified. Previously generated PDFs already on disk are not rewritten or removed. |
| High | Production build could emit source maps. | Fixed: `build.sourcemap` is false; current build emitted no `.map` files. |
| High | Dependency audit found vulnerable Express/Vite transitive packages. | Fixed in lockfile: direct versions are pinned and upgraded; `npm audit --audit-level=high` currently reports zero vulnerabilities. |
| Medium | Express had permissive CORS, no security headers, no request field allowlists, and no rate limits. | Fixed in current API: CORS middleware removed, common headers and CSP added, JSON bodies limited to 1 MB, selected create/update routes reject unknown keys, and single-process IP/user rate limits added. The limiter is not distributed and is not suitable for multiple API instances. |
| Medium | Exception details and user data could appear in browser console/error UI. | Fixed in current UI paths: the error boundary gives a generic message; exception values are not rendered; browser service warnings no longer log exception objects; the old e2e script no longer prints response/database records. |
| Medium | External Google Fonts were loaded without SRI and conflicted with a strict self-only script policy. | Fixed: remote font links removed; system fallback fonts are used. |
| Medium | API listen address allowed direct public binding. | Fixed: Express listens on loopback for reverse-proxy use. The proxy/live host has not been verified. |
| Medium | No CI lint/dependency automation or private vulnerability-reporting instructions were present. | Added ESLint, GitHub Actions lint/test/build/audit and Gitleaks steps, Dependabot config, and `SECURITY.md`. Preview deployment is not configured. |

## Issues that remain before public launch

| Severity | Outstanding issue | Manual action / next implementation |
|---|---|---|
| Critical | The supplied brief says the live site uses plain HTTP on a raw IP. This workspace cannot buy/control a domain, issue a certificate, or verify the live host. Nginx headers are configured, but HTTP→HTTPS redirect and HSTS are intentionally not enabled before valid TLS. | Choose/point a real domain to the actual host, install a certificate, add the HTTPS server block and HTTP redirect, then enable HSTS and verify headers in a browser. The current Nginx file is a header/deny example, not a completed certificate deployment. |
| Critical | Repository root contains `.env`, `oracle_key.pem`, and `.secrets`; these paths were deliberately not opened at the user’s direction. Their contents and validity are unknown. | Review/rotate any live credentials/private keys from a secure console before pushing. Keep these paths excluded from Git and deployment archives. User reports there is no Git history yet; history could not be independently checked. |
| High | `SESSION_SECRET` is not configured by this codebase; authentication fails closed until the service manager supplies a random 32+ byte secret. | Configure it outside source control, restart the API, and validate registration/login through the HTTPS domain. Never place it in a `VITE_*` variable. |
| High | Privileged-role provisioning is offline only. | `scripts/grant-role.cjs` grants advocate/admin roles from a local SQLite operator session, records the OS actor, and revokes sessions. Operators must verify the account identity out of band before running it. |
| High | No real Google OAuth verifier is configured. Google sign-in is visibly unavailable. | Configure a real OAuth provider and verify signed ID tokens server-side before enabling the button; add the production domain to the provider allowlist. |
| Informational | Legacy project documents describe a Firebase schema, but no Firebase runtime is active. | The current implementation and CI target Express/SQLite. The old schema document is now marked as a legacy proposal; Firebase emulator work is not applicable unless a migration is approved. |
| High | No real payment provider, order/signature flow, webhook, escrow/trustee, OTP, real email/WhatsApp provider, KYC, legal AI, or document e-sign provider is connected. | Keep these workflows marked Demo/Coming soon. Confirm providers and legal responsibilities before enabling any real money or identity processing. |
| High | Production SQLite is local and multi-instance locking/retention are not addressed. | Production requires native SQLite and disallows JSON fallback. Encrypted backup/restore scripts exist but require a live non-production drill, remote configuration, monitoring, and a retention/deletion policy. |
| High | Bilingual legal notices are draft-only; consent/export/delete APIs do not replace a complete user-facing retention, withdrawal, and shared-record review. | Obtain counsel review, provide a real grievance contact, finish retention/withdrawal UI, and approve account-data retention before collecting real data. |
| High | Existing sample PDFs under `server/storage` and repository archives may contain fabricated or sensitive material; they were not inspected or modified. | Review and remove/replace old samples and inspect deployment archives using a redacted secret scan before push. |
| Medium | Nginx template has not been checked with `nginx -t` on a target server; no live route test was possible. | Validate Nginx config and confirm `.env`, `.git`, backup, key, zip, node_modules, and directory listing are inaccessible from the public host. |
| Medium | ESLint has unused-variable and hook-dependency warnings. JavaScript has no full frontend typecheck. | Server-side JavaScript property checks now run with TypeScript; the frontend remains JavaScript and is checked through ESLint/build/tests. |
| Medium | GitHub Actions preview deployment and end-to-end browser tests are not configured. The API tests call route handlers directly; local loopback HTTP was blocked by the environment sandbox. | Add preview deployment credentials/provider and browser E2E once the hosting target/domain is selected. |
| Low | Accessibility/Lighthouse audit, image optimization, and browser CSP violation review have not been run. | Perform those checks against the real HTTPS domain and refine CSP from observed violations. |

## Verification performed

- `node --check` on all four `server/*.js` files: passed.
- `npm run typecheck`: passed using TypeScript 5.8.3, `@types/express` 4.x and `@types/node`.
- ESLint with `no-undef`, `no-unused-vars`, and `import/no-unresolved`: 0 errors, 126 warnings. The exit code is 0; lint is not warning-free.
- `npm test`: passed, 27 tests, including production seed gating, CSRF rejection, session revocation, upload type/size/path/tenancy checks, JPEG EXIF removal, rent API writes, two-party condition confirmation, consent/export/delete behavior, bilingual legal-content parity, and auth/service tests.
- `npm run build`: passed; production source maps are disabled.
- `npm audit --audit-level=high`: `found 0 vulnerabilities`.
- `npm run audit:identifiers`: scanned 51 source files; reported 163 singleton identifiers and 32 near-common candidates. The hits were reviewed; malformed names and method references were corrected.
- Gitleaks 8.30.1 scanned 57 staged baseline files and 86 staged snapshot-diff files before the two local commits. Both scans returned no findings and printed no paths. Current repair changes have not been staged or scanned by Gitleaks.
- Clean source archive check: `node --test tests/*.test.js` passed 21/21. It is the pre-hardening baseline; the 22- and 25-test Changelog entries are later checkpoints, while the current checkout has 27 tests.
- No browser test, live host check, Nginx config test, scan of excluded secret/archive contents, Firebase emulator test, or penetration test was performed.

## Security review notes requiring owner decision

- `server/db.js` advocate listing includes unassigned tenancies for every advocate. The list response contains tenant/landlord contact and tenancy details; detail routes apply stricter party checks. Confirm whether all verified advocates may list unassigned records.
- `/api/getSecureDocumentDownloadUrl` returns a direct session-authorized URL and an `expiresAt` timestamp, but does not sign the URL or enforce that timestamp. The stream route still requires a session and tenancy-party authorization; the five-minute field is informational only.
- Account deletion removes files and document rows uploaded by the user even when their scope is shared, while its response says condition-report evidence is retained for record integrity. This can leave evidence references without their document/file.
- The test harness contains demo password literals in `tests/api-harness.cjs`, `tests/security-and-workflows.test.js`, and `tests/services.test.js`; they are fixtures, not live credentials. Remove/replace them before any public push.
