# API authorization matrix

This is the expected contract for the current Express API, based on route middleware and handler checks. `Party` means a tenant/landlord whose user ID is linked to the tenancy. `Assigned verified advocate` means the case's `assignedAdvocateId` matches the session and the account is verified. A blank/denied cell means deny. Matrix tests are incomplete; do not treat this document as full test coverage.

| Route | Anonymous | Tenant / landlord | Advocate | Admin |
|---|---|---|---|---|
| `GET /api/health` | health only | health only | health only | health only |
| `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/google`, `POST /api/auth/logout` | public auth rules | own session rules | own session rules | own session rules |
| `GET /api/auth/me` | deny | own session | own session | own session |
| `GET /api/tenancies` | deny | own party tenancies | verified only; assigned: full; unassigned: id/type/city/status only | only records where admin is also a tenancy party |
| `POST /api/tenancies` | deny | approved landlord; validated tenant/property | deny | deny |
| `GET /api/properties` | deny | authenticated data filtered to caller's properties | deny | all properties |
| `POST /api/properties` | deny | landlord role | deny | deny |
| `GET /api/rentRecords`, `POST /api/rentRecords` | deny | tenancy party only | deny | deny |
| `GET /api/documents`, `POST /api/documents` | deny | tenancy party; upload own tenancy docs | verified assigned advocate reads only `advocate_review`; upload denied | deny |
| `GET /api/condition-reports`, `GET /api/condition-reports/compare` | deny | tenancy party | verified assigned advocate read-only | deny |
| `POST /api/condition-reports`, `/api/condition-reports/:reportId/items`, `/evidence`, `/confirm` | deny | tenant/landlord only | deny | deny |
| `GET /api/me/consents`, `POST /api/me/consents/withdraw`, `GET /api/me/export`, `POST /api/me/delete` | deny | own records only | own records only | own records only |
| `POST /api/deposit-clock`, `GET /api/deposit-clock`, `POST /api/deposit-clock/:clockId/deductions`, `POST /api/deposit-clock/:clockId/deductions/:deductionId/respond` | deny | tenant/landlord; role/ownership checked per action | deny | deny |
| `GET /api/notifications` | deny | own notifications | own notifications | own notifications |
| `GET /api/advocateQueue`, `POST /api/advocateQueue/review` | deny | deny | verified advocate; assigned case only | deny |
| `POST /api/dispatchNotification`, `POST /api/recordAuditEvent` | deny | deny (trusted process only) | deny (trusted process only) | deny (trusted process only) |
| `GET /api/streamDocument`, `POST /api/getSecureDocumentDownloadUrl` | deny | uploader always; otherwise `mutual` only to tenancy parties | verified assigned advocate only for `advocate_review` documents | deny unless uploader |
| `POST /api/updateDocumentScope`, `POST /api/deleteDocument` | deny | uploader only | uploader only | uploader or admin |
| `GET /api/documents/vault-files` | deny | deny (legacy unscoped vault is disabled) | deny | deny |
| `POST /api/documents/generate` | deny | authenticated but returns 503 pending legal review | authenticated but returns 503 | authenticated but returns 503 |

## Required test cases before opening registration

- Every route above: anonymous request denied except explicitly public health/auth endpoints.
- Tenant A cannot read or mutate Tenant B's tenancy, rent, documents, reports, deposit clock, or notifications.
- Landlord can act only on their own tenancy; advocate can see minimal unassigned metadata and full data only after assignment.
- Role escalation is denied at registration and in every update path; admin-only actions require a separately verified admin grant.
- Document download/stream/scope/delete paths test tenancy membership, uploader identity, and private/mutual/advocate-review scope.
- Account deletion anonymizes actor/uploader identity while retaining evidence-linked records; export excludes unrelated users' data.

Current evidence: `tests/http-security.test.js` introspects the Express route table and sends a real anonymous HTTP request to every registered protected API route; each returns 401. Real-HTTP isolation tests use separate tenant and landlord accounts to verify tenancy list, notifications, rent, documents, condition reports/comparison, deposit clock, evidence, document download/scope/delete, and deduction endpoints do not expose or mutate another account's records. Scope tests verify private documents are uploader-only, mutual documents are available to tenancy parties, and `advocate_review` documents are available only to the assigned verified advocate. Advocates are read-only on condition reports and cannot access deposit clocks; unverified advocates are denied case reads. Tests cover admin-only read/approval denial for tenant, landlord, and advocate; trusted-process-only write denial for those roles; and admin-wide versus user-scoped property listing. Other tests cover assigned/unassigned tenancy field masking, selected landlord/property workflows, manager approval, and privacy controls. The positive/negative matrix for every role and every row above is still incomplete; add tests for the remaining role/route denial and allow pairs before enabling production registration.
