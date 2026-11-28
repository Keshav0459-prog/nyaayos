# Corruption repair log

Repairs are recorded against the current working tree. The baseline and corrupted-snapshot commits remain unchanged; these repairs are uncommitted.

| File:line | Before | After |
|---|---|---|
| `server/server.js:10` | `x-powereb-by` | `x-powered-by` |
| `server/server.js:34,40` | `pruneExpirebRateEntries`, `winbowMs` | `pruneExpiredRateEntries`, `windowMs` |
| `server/server.js:64` | `coulb not be verified` | `could not be verified` |
| `server/server.js:117-124` | JPEG markers `0xba/0xb9/0xb0..0xb7`; `reabUInt16BE` | Correct SOS/EOI/restart markers `0xda/0xd9/0xd0..0xd7`; `readUInt16BE` |
| `server/server.js:139-145` | `reabUInt32BE`, misspelled end offset | `readUInt32BE`, `end` |
| `server/server.js:152` | default public directory `bist` | `dist` |
| `server/server.js:247,249` | `heaber` | `header` |
| `server/server.js:336,359,560` | `getRentRecorbs`, `createRentRecorb` | `getRentRecords`, `createRentRecord` |
| `server/server.js:342,346,706` | `amountPaib` | `amountPaid` |
| `server/server.js:355` | `recordeb_by_tenant` | `recorded_by_tenant` |
| `server/server.js:480` | audit detail key `itemIb` | `itemId` |
| `server/server.js:495` | `db.abbConditionEvidence` | `db.addConditionEvidence` |
| `server/server.js:508` | response key `belivery` | `delivery` |
| `server/server.js:556` | `exportebAt` | `exportedAt` |
| `server/server.js:828` | `res.heabersSent` | `res.headersSent` |
| `server/db.js:335,565,627` | `SEED_TENdNCIES` | `SEED_TENANCIES` |
| `server/db.js:392-393` | `eilla 12` | `Villa 12` |
| `server/db.js:400,416,432,815,849,990,1000` | `eacant`, `eerified` | `Vacant`, `Verified` |
| `server/db.js:815` | default type `Residential dpartment` | `Residential Apartment` |
| `server/db.js:246-283,1215-1224` | `closeddt`, `respondeddt` | `closedAt`, `respondedAt`, with best-effort migration of existing misspelled columns |
| `src/components/Modals.jsx:1-365` | `useHtate`, `onHubmit`, wrong callback/state names and malformed date/labels | `useState`, `onSubmit`, matching callback/state names, `toLocaleDateString`, corrected labels |
| `tests/api-harness.cjs:67-104` | No valid rent-write or JPEG EXIF regression check | Added assertions for rent API method names and JPEG metadata stripping |
| `tests/oracle-backend.test.js:16,40,58-60,63,90,100,110,115,117,127` | Misspelled test labels/data (`drjun`, `ddvocate`, `SHd`, `Oduth`, etc.) | Corrected names and labels |
| `scripts/create-artifact.ps1` | Hardcoded local user output path and incomplete exclusions | Repository-relative output; excludes `.env*`, `.secrets`, key files, local databases/storage, build and archive files |
| `package.json:13-14`, `server/express.d.ts` | No repeatable identifier/type check | Added identifier-audit and TypeScript-check scripts; uses TypeScript 5.8.3 and Express 4 typings for this Express 4 app |

## Diagnostic scan

`npm run audit:identifiers` uses the TypeScript parser to list identifiers/property names used once and names one edit away from the configured common-name list. The final scan covered 51 source files and reported 163 singleton names and 32 near-common candidates. I reviewed the candidate names and singleton list, corrected malformed identifiers, and found the remaining hits to be expected one-off JSX names, HTML attributes, callback parameters, or deliberate camelCase aliases.
