# Requested phase status

| Phase | Status | Notes |
|---|---|---|
| A1 Seed and demo data | Done for production gating | `SEED_DEMO=1` is development-only; production never seeds. |
| A2 CSRF and secure cookies | Implemented | Origin/Referer + custom header; production HTTPS origin and Secure cookie are required. |
| A3 Proxy-aware throttling | Partial | Nginx overwrites XFF; IP/account throttles and blocked-event audit exist. Distributed limiter and explicit proxy-chain integration test remain. |
| A4 Verification/reset/password | Partial | scrypt, 12-character minimum, common-password list, and login failure throttling. Email verification and reset token delivery are not implemented. |
| A5 Session revocation | Done | Token version is checked each request and incremented on logout/offline role change. |
| A6 Offline role grants | Done | CLI only grants advocate/admin and records actor/action. |
| A7 Audit chain | Partial | New entries hash-chain in SQLite/JSON; legacy rows are an unverifiable boundary and no independent remote immutable sink exists. |
| A8 SQLite and backups | Partial | Production SQLite required; private paths, encrypted backup/restore scripts and timer template. Live restore drill and remote are not configured. |
| A9 Header consistency | Done in templates | Express/Nginx policies match; Nginx hides duplicate proxied security headers. Host validation remains. |
| A10 Cleanup inventory | Partial | Filename-only inventory script; old archives/PDFs were not opened or scanned. |
| C1 Binary uploads | Partial | Real authenticated PDF/JPEG/PNG upload, 10 MB cap, signatures, random storage names, SHA-256, metadata stripping, attachment downloads. No video support, malware scanning, or streaming multipart transport. |
| C2 Condition reports / OTP | Partial | Party-scoped move-in/out reports, items, immutable evidence references, hashed 5-minute OTPs, max 3 attempts, two-party lock, and comparison API. OTP is returned only as a development demo code; no production delivery provider or UI exists. |
| C3 Deposit clock | Partial | Demo reminder date, integer-paise deduction proposals, tenant accept/dispute, notifications, and audit events. No scheduler/UI or legally approved statutory deadline exists. |
| C4 Advocate portal | Partial | Existing assigned-case review is present; submission/proposal portal is not. |
| C5 Schedule D/22-F guide | Partial | Draft guide at `docs/SCHEDULE_D_22F_GUIDE.md`; source-linked, not legal advice, and requires enrolled-advocate review. |
| C6 Payments | Demo only | Self-reported ledger; no provider, order, signature, webhook, escrow, or real payment claim. |
| D1 Consent ledger | Partial | Signup and per-upload consent are versioned and withdrawable through API; language/legal approval and withdrawal UI remain. |
| D2 Export/delete/retention | Partial | Own-account JSON export and password-confirmed anonymize/delete API; shared records/audit evidence retained and disclosed. Retention job/UI/legal retention policy remain. |
| D3 Bilingual legal pages | Partial | Draft English/Hindi privacy, terms, disclaimer, and grievance pages exist; grievance contact and lawyer review are outstanding. |
| D4 Language switcher | Partial | Legal pages have English/Hindi switch and parity test; the rest of the app is not localized. |
| E1-E3 Tests / CI / preview | Partial | 27 Node tests, lint/build/CI/audit/Gitleaks workflow. `npm audit` could not reach the registry; browser E2E and preview deploy remain. |
| E4 Deployment | Partial | Nginx + systemd + backup timer templates added; live host/TLS validation remains, HSTS commented out. |

