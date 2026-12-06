# NyaayOS security and implementation audit

Audit date: 2026-11-28. Scope: source and configuration files under `C:\nyaayos`, excluding `.env`, `oracle_key.pem`, `.secrets`, generated archives, `node_modules`, `dist`, and binary database/PDF files as requested. The project is a React/Vite client plus an Express API and SQLite/file-backed persistence; it does not currently use Firebase. This audit describes what the source does, not what is deployed. The first pass findings below record the pre-remediation state; current authorization is summarized in the last column and the security report.

Follow-up changes: production seed gating, origin checks, Secure-cookie startup requirements, session revocation, offline role provisioning, hash-chained audit records, binary document upload, TLS/systemd/backup templates, and bilingual draft legal pages have since been added. Current phase limits are tracked in `docs/PHASE_STATUS.md`.

## Data collections and access observed

There are no Firestore collections or Firestore security rules in this repository. `src/lib/firebase.js` exports compatibility stubs and declares Firebase disabled. Server persistence defines these SQLite tables in `server/db.js`:

| Table | Data | API access found | Authorization observed |
|---|---|---|---|
| `users` | identity, contact, role, advocate verification | `/api/auth/login`, `/register`, `/google` | Current: scrypt password verification and HttpOnly signed sessions; new role is always tenant, manager status can be pending, Google auth is disabled. No self-service role update route. |
| `tenancies` | parties, addresses, rent/deposit, agreement/status | GET/POST `/api/tenancies` | Current: session required; GET filtered by authenticated uid/role; tenant create binds tenant uid and forces pending state, and requires approved manager. |
| `properties` | owner, address, rent, occupancy | GET/POST `/api/properties` | Current: owner/admin read; create requires manager role plus approved manager status, with owner bound to session. |
| `rent_records` | amounts, methods, references, tenancy and party IDs | GET/POST `/api/rentRecords` | Current: session/tenancy party required; only tenant can create a self-reported ledger entry, with status and parties server-bound. |
| `documents` | document metadata, uploader, scope, storage path/hash | GET/POST `/api/documents`, scope/delete/download endpoints | Current: authenticated tenancy-party upload accepts PDF/JPEG/PNG with a 10 MB limit, content signature checks, random storage name, server hash, and attachment download; no malware scan/video support. |
| `notifications` | recipient, content, read state | GET `/api/notifications`, POST `/api/dispatchNotification` | Current: reads only own records; client create is denied. |
| `advocate_queue` | assigned review cases and approval status | GET `/api/advocateQueue`, POST `/api/advocateQueue/approve` | Current: verified advocate role required, queue filtered to assigned cases; offline role provisioning is provided by `scripts/grant-role.cjs`. |
| `audit_logs` | actor, action, target, details | POST `/api/recordAuditEvent` | Current: client endpoint denied; registration audit is server-written. |
| `consent_records` | user, purpose, policy version, accept/withdraw timestamps | `/api/auth/register`, document upload, `/api/me/consents` | Current: signup/upload require a consent flag; user can inspect and withdraw an active purpose through the API. |
| `condition_reports`, `condition_items`, `condition_evidence` | shared move-in/out condition snapshots and confirmations | `/api/condition-reports*` | Current: tenancy-party access, immutable evidence references, each party confirms with an authenticated session; second confirmation locks the report. No OTP is issued. |
| `deposit_clocks`, `deposit_deductions` | informational reminder date, paise deductions, tenant response | `/api/deposit-clock*` | Current: tenancy party access; manager proposes integer-paise deductions, tenant accepts/disputes; no money moves. Calendar-month reminder is informational and requires counsel review. |

In development only, when native SQLite is unavailable, logical collections can use JSON files under `DATA_DIR`. Production fails closed without native SQLite. Fictional seed records are only inserted when `SEED_DEMO=1` and never in production.

## HTTP endpoints / Cloud Functions

No Firebase Cloud Functions exist. `server/server.js` exposes Express endpoints:

- GET `/api/health`
- POST `/api/auth/login`, `/api/auth/register`, `/api/auth/google`
- GET/POST `/api/tenancies`
- GET/POST `/api/properties`
- GET/POST `/api/rentRecords`
- GET/POST `/api/documents`
- GET `/api/notifications`; POST `/api/dispatchNotification`
- GET `/api/advocateQueue`; POST `/api/advocateQueue/approve`
- POST `/api/recordAuditEvent`
- GET/POST `/api/condition-reports*`, party-scoped `/confirm` (no OTP route)
- GET/POST `/api/deposit-clock*`
- GET `/api/me/export`, POST `/api/me/delete`, GET/POST `/api/me/consents*`
- GET `/api/streamDocument`; POST `/api/documents/generate`
- GET `/api/documents/vault-files`
- POST `/api/getSecureDocumentDownloadUrl`, `/api/updateDocumentScope`, `/api/deleteDocument`

Except for `/api/health` and authentication routes, API endpoints now require a valid signed session. The file listing endpoint is disabled; document streaming requires an authorized document ID. PDF generation is disabled until document templates receive legal review. The API listens on `127.0.0.1`, with CORS middleware removed. See `SECURITY_REPORT.md` for remaining limits.

## Client rendering and input surfaces

React JSX renders input-derived values using ordinary JSX text/attributes. Dynamic fields include names, emails, addresses, tenancy/property names, notes, document names, notification title/message, payment references, and review notes. React escapes these values by default. Search found no `dangerouslySetInnerHTML` or direct `.innerHTML` use. PDF generation is disabled pending legal template review. Forms remain in the development preview; production entry is a closed pilot notice. Server validation is stronger than client validation; a shared Zod schema is not yet used.

## Browser storage

No `localStorage` or `sessionStorage` use remains in `src`. Former keys were `nyaayos_user_profile`, `nyaayos_auth_token`, `nyaayos_audit_logs`, `nyaayos_documents`, `nyaayos_properties`, `nyaayos_rent_records`, `nyaayos_notifications`, `nyaayos_tenancies`, `nyaayos_advocate_queue`, `nyaayos_advocate_applicants`, plus Google pending email/name keys. Demo/profile state now lives in process memory; API auth uses an HttpOnly cookie.

## Environment/configuration references (without reading `.env`)

- `PORT` and `STORAGE_DIR` in `server/server.js`.
- `DATA_DIR` in `server/db.js`.
- `SESSION_SECRET` is required by `server/auth.js` and must be supplied by the process environment; `.env.example` contains an empty placeholder. This repository does not load `.env` itself.
- `import.meta.env` / `process.env` are inspected in `src/lib/firebase.js`; no active Firebase configuration is loaded by that module.
- Production and development now use separate dynamic entry chunks. The production build emits only the closed pilot page; development preview UI is excluded from the production asset graph.
- No source reference to Razorpay secret key or a `VITE_*` secret was found. The root `.env`, `oracle_key.pem`, and `.secrets` paths exist, but were deliberately not opened. Their contents and whether any values are real remain unverified.
- Google Fonts were removed from `index.html`; production source maps are disabled.

## Client-written role/status fields

- Signup still sends a requested role for tenant/manager intent, but the server ignores it for role assignment: it creates tenant and sets pending manager state if requested. Advocate UI is disabled; the server rejects advocate/admin role requests.
- `AuthContext` uses the dormant Firebase profile path only if the Firebase stub is ever replaced. The active Express flow obtains profile from `/api/auth/me`; local profile state is memory-only and not authorization. Role switching is demo-only.
- Client services still contain simulated status writes. Active API routes validate role/ownership and do not accept caller-supplied role/status/verification fields. Client audit/notification creation endpoints are denied.

## Feature claims observed

No evidence of Razorpay integration, escrow provider, KYC verification provider, WhatsApp provider, or server-side Legal AI integration was found in the active server package. The development preview contains fixture records and simulated workflows; payments are self-reported ledger entries. The production build is intentionally closed while launch gates are unresolved. PDF generation returns HTTP 503 until legal templates are reviewed. Older static PDFs were excluded from review and may contain obsolete claims.

## Initial severity assessment (pre-remediation)

- Critical: API has no authentication; caller-controlled IDs permit broad read/write access to sensitive tenancy, document, payment, and user data.
- Critical: login/register/Google flows issue predictable synthetic tokens or accept unverified identity claims; roles can be self-selected.
- High: public document streaming and vault listing can expose sensitive files; download URL is not signed.
- High: document upload/scope/delete, status transitions, notifications, and audit events trust client-provided metadata.
- High: PII is stored in localStorage caches and simulated business records.
- Medium: permissive CORS, no rate limiting, no request schema/field allowlists, and no security headers are configured in Express.
- Medium: errors/logging are inconsistent; error boundary logs exception details.
- Medium: production sourcemap setting is not explicit; external Google Fonts has no SRI/self-hosting.
- Not assessed: secrets in excluded files, live host/domain/HTTPS, provider console settings, backups, deployed rules, and Git history. User reports there is no Git history yet.

Current fixes and outstanding issues are listed in `SECURITY_REPORT.md`.
