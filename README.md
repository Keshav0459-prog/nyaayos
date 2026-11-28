# NyaayOS — Rent Shield Demo

> **Brand Positioning:** *"Rental paperwork, better organised."*  
> **Preview message:** *"Organise example tenancy details and document drafts."*  
> **Scope:** Rajasthan tenancy workflows are shown with sample data. Public launch status is not confirmed.  
> **Tech Stack:** **React 18**, **Vite**, **Express**, **SQLite**, **Tailwind CSS**.

---

## 1. Project Overview & Deliverables

This repository is a product UI demo and a partially hardened Express/SQLite API. It is not ready for public launch and must not be used for real identity, legal, tenancy, or payment records. The screens use example data and show simulated workflows.

### The 4 Platform Modules
1. **Rent Shield (Demo):** UI previews for tenants, property managers, advocates, and administrators. Role approval and several workflows are simulated or unavailable.
2. **Inheritance Vault:** Clearly designated with a disabled **"Coming Soon"** status; no fake workflows.
3. **Gig Passport:** Clearly designated with a disabled **"Coming Soon"** status; no fake workflows.
4. **Justice Filing:** Clearly designated with a disabled **"Coming Soon"** status; no fake workflows.

---

## 2. React Project Structure

```
c:\nyaayos\
├── src/
│   ├── components/
│   │   ├── Navigation.jsx          # Public Header & App Sidebar (with mobile drawer)
│   │   ├── StudioToolbar.jsx       # Studio Toolbar (Screen Hopper, Role Selector & Viewport Switcher)
│   │   └── Modals.jsx              # Modals: Record Payment, Upload Doc, Preview File, Advocate Approval
│   ├── data/
│   │   └── mockData.js             # Realistic Rajasthan tenancy datasets (Jaipur, Jodhpur, Udaipur)
│   ├── screens/
│   │   ├── HomeScreen.jsx                  # Screen 1: Public Homepage
│   │   ├── SignInScreen.jsx                # Screen 2: Multi-Role Sign In
│   │   ├── RegisterScreen.jsx              # Screen 3: Account Registration
│   │   ├── TenantDashboardScreen.jsx       # Screen 4: Tenant Dashboard
│   │   ├── LandlordDashboardScreen.jsx     # Screen 5: Landlord Multi-Property Dashboard
│   │   ├── PropertyDetailsScreen.jsx       # Screen 6: Property Information Registry Form
│   │   ├── CreateTenancyWizardScreen.jsx   # Screen 7: 7-Step Tenancy Agreement Draft Wizard
│   │   ├── TenancyOverviewScreen.jsx       # Screen 8: Tenancy Record Dossier
│   │   ├── DocumentVaultScreen.jsx         # Screen 9: Demo document list
│   │   ├── AgreementWorkspaceScreen.jsx    # Screen 10: Agreement Workspace & Clause Editor
│   │   ├── AdvocateWorkspaceScreen.jsx     # Screen 11: Demo advocate review workspace
│   │   ├── RentRecordsScreen.jsx           # Screen 12: Manual Rent Records Ledger & Receipts
│   │   ├── CollaborationScreen.jsx         # Screen 13: Invitations & Collaboration
│   │   ├── NotificationsScreen.jsx         # Screen 14: In-App Notifications
│   │   ├── AdminScreen.jsx                 # Screen 15: Demo administration screen
│   │   └── DesignSystemScreen.jsx          # Screen 16: Design Tokens, Components & UX States
│   ├── App.jsx                     # Root router & application state orchestrator
│   ├── index.css                   # Tailwind styles, tabular numerals & typography tokens
│   └── main.jsx                    # React 18 DOM mount entry point
├── public/
├── index.html                      # Vite entry HTML
├── vite.config.js                  # Vite configuration
├── tailwind.config.js              # NyaayOS brand tokens & color palettes
├── package.json                    # Dependencies & scripts
└── DESIGN.md                       # Comprehensive design system & UX specification
```

---

## 3. Four Dedicated Roles & Access Control

| Role | Access Scope | Key Capabilities |
|---|---|---|
| **Tenant** | Demo workspace | View example records, simulate ledger entries, and preview document screens. |
| **Landlord / Manager** | Demo workspace | Example property and tenancy screens. New manager access is pending review; no approval system is connected. |
| **Advocate Reviewer** | Demo workspace | Example review screens only. No advocate credential check or real document approval is connected. |
| **Administrator** | Demo workspace | Example admin screens only. No role changes or privileged management actions are issued. |

---

## 4. Key UX Rules Enforced

- **Zero Escrow / No Banking Gateway:** Rent records and security deposits are explicitly labeled as **user-recorded entries** for documentation only. NyaayOS does not hold funds or act as an intermediary.
- **Advocate Review:** The review workspace is a demo. No human review has been completed through this app.
- **Statutory Execution Disclaimers:** Clear notice that generation of a PDF draft does not constitute legal execution without formal Rajasthan stamp paper/e-stamping and physical attestation.
- **8 Distinct UX States:** Every component is demonstrated in *Default, Focus, Filled, Error, Loading, Success, Disabled, and Empty* states.
- **True Mobile Responsiveness:** Mobile hamburger menu, collapsible side navigation drawer, fluid typography, touch-friendly form inputs, and horizontal scroll tables.

---

## 5. Development & Build Commands

```bash
# Start development server
npm run dev

# Build production bundle
npm run build

# Preview production build locally
npm run preview
```

## Current implementation and safe local setup

This checkout currently runs a React/Vite demo client and an Express/SQLite API. Firebase is not configured in this codebase; Firebase compatibility exports are stubs. Browser-only sample data clears when the page session ends. Fictional server seed records require explicit `SEED_DEMO=1` in development and are never seeded in production. Do not enter real identity, payment, or tenancy documents in the preview.

### Local full-stack development

Run the API and Vite in separate PowerShell terminals. The API requires a per-run session secret; the Vite `/api` proxy forwards requests to the loopback API.

```powershell
$env:SESSION_SECRET = node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
npm run start:api
```

In a second terminal, run `npm run dev`, open the displayed local URL, and register a test account. The development API uses SQLite when available. Avoid `SEED_DEMO=1` unless you need fictional fixture rows. Production variables and paths are documented in `.env.example` and `deploy/README.md`.

Install dependencies with `npm ci`, then run `npm run dev` for the client and `npm run start:api` for the API. The API listens on `127.0.0.1:5000` and is intended to sit behind a reverse proxy. For local API authentication, set a random `SESSION_SECRET` of at least 32 bytes in the process environment before starting the API. Production sessions use HttpOnly, SameSite cookies and require HTTPS (`NODE_ENV=production` enables Secure cookies). The API refuses registration/login when the signing secret is missing.

Before deployment, use a real domain with valid TLS, configure the Nginx server name and certificate, and set `PORT`, `DATA_DIR`, `STORAGE_DIR`, `NODE_ENV`, and `SESSION_SECRET` through the service manager. Never serve this repository root as a web document root. See `SECURITY.md`, `AUDIT.md`, and `SECURITY_REPORT.md` for current limits and outstanding deployment work.

Quality commands: `npm run lint`, `npm test`, `npm run build`, and `npm audit --audit-level=high`.
