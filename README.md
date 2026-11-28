# NyaayOS — Complete Product UI/UX Design & React Application Suite

> **Brand Positioning:** *"Rental paperwork, better organised."*  
> **Supporting Message:** *"Manage tenancy details, organise documents and keep important rental records together. Currently available in Rajasthan."*  
> **Territorial Scope:** Exclusively **Rajasthan, India** (Jaipur, Jodhpur, Udaipur, Kota, Ajmer, Bikaner).  
> **Tech Stack:** **React 18**, **Vite**, **Tailwind CSS**, **Lucide React**.

---

## 1. Project Overview & Deliverables

NyaayOS is a production-quality, multi-module digital platform designed for rental management, documentation, and tenancy record-keeping. The application is built using a modern **React component architecture** with full mobile and desktop responsiveness, dynamic state synchronization, and accessible interactive workflows.

### The 4 Platform Modules
1. **Rent Shield (Active Module):** Fully designed, functional React application screens for tenants, property owners/managers, and verified advocates in Rajasthan.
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
│   │   ├── DocumentVaultScreen.jsx         # Screen 9: Document Vault & Storage
│   │   ├── AgreementWorkspaceScreen.jsx    # Screen 10: Agreement Workspace & Clause Editor
│   │   ├── AdvocateWorkspaceScreen.jsx     # Screen 11: Rajasthan Bar Verified Advocate Review Workspace
│   │   ├── RentRecordsScreen.jsx           # Screen 12: Manual Rent Records Ledger & Receipts
│   │   ├── CollaborationScreen.jsx         # Screen 13: Invitations & Collaboration
│   │   ├── NotificationsScreen.jsx         # Screen 14: In-App Notifications
│   │   ├── AdminScreen.jsx                 # Screen 15: Administration Portal
│   │   └── DesignSystemScreen.jsx          # Screen 16: Design Tokens, Components & UX States
│   ├── App.jsx                     # Root router & application state orchestrator
│   ├── index.css                   # Tailwind styles, tabular numerals & typography tokens
│   └── main.jsx                    # React 18 DOM mount entry point
├── public/
├── index.html                      # Vite entry HTML with Google Fonts
├── vite.config.js                  # Vite configuration
├── tailwind.config.js              # NyaayOS brand tokens & color palettes
├── package.json                    # Dependencies & scripts
└── DESIGN.md                       # Comprehensive design system & UX specification
```

---

## 3. Four Dedicated Roles & Access Control

| Role | Access Scope | Key Capabilities |
|---|---|---|
| **Tenant** | Personal Tenancy | View active lease, self-record rent payments, attach UPI/bank slips, upload move-in photos, download drafts. |
| **Landlord / Manager** | Multi-Unit Registry | Manage Jaipur/Jodhpur units, initiate 7-step agreement wizards, acknowledge tenant rent slips, request documents. |
| **Advocate Reviewer** | Legal Queue | Licensed advocates (Rajasthan Bar Council) perform formal human reviews of agreement clauses, annotating notes and issuing approvals. |
| **Administrator** | Governance | Restricted internal console for vetting advocate credentials, managing Rajasthan tenancy clause templates, and security auditing. |

---

## 4. Key UX Rules Enforced

- **Zero Escrow / No Banking Gateway:** Rent records and security deposits are explicitly labeled as **user-recorded entries** for documentation only. NyaayOS does not hold funds or act as an intermediary.
- **Human Advocate Action:** Legal draft reviews are real human professional endorsements, not automated AI outputs.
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
