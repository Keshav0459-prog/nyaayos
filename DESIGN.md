# NyaayOS Design System & Product Architecture Specification

**Product Name:** NyaayOS (Rent Shield)  
**Positioning:** Digital rental documentation and tenancy management platform  
**Territorial Scope:** Currently available exclusively in **Rajasthan, India** (Jaipur, Jodhpur, Udaipur, Kota, Ajmer, Bikaner, etc.)  
**Core Brand Message:** *"Rental paperwork, better organised."*  
**Supporting Message:** *"Manage tenancy details, organise documents and keep important rental records together. Currently available in Rajasthan."*  

---

## 1. Brand Philosophy & Positioning Rules

1. **Not a Law Firm / No AI Lawyer Pretensions:**  
   NyaayOS is an independent technology platform providing digital documentation, storage, and record-keeping software. It does NOT provide legal advice, does not pose as an "AI lawyer", and does not replace courts, rent tribunals, or statutory authorities under the Rajasthan Rent Control Act.
2. **Strict Non-Escrow & Non-Banking Architecture:**  
   NyaayOS holds zero money. Security deposits are tracked strictly as **recorded values** agreed upon in lease drafts. Rent records are **user-recorded entries** (with self-reported UPI/NEFT/cheque details and uploaded receipts). No fake payment gateway UI or pretend escrow guarantees are presented.
3. **Four Clear Modules (Deliberate Initial Scope):**  
   - **Rent Shield:** Active production module with complete functional screens.
   - **Inheritance Vault:** Clear "Coming Soon" status; disabled non-functional trigger.
   - **Gig Passport:** Clear "Coming Soon" status; disabled non-functional trigger.
   - **Justice Filing:** Clear "Coming Soon" status; disabled non-functional trigger.
4. **Visual Aesthetics:**  
   Calm, structured, editorial, human, modern Indian SaaS brand. Avoids generic AI landing page tropes (no purple/pink glowing gradients, floating UI cards, 3D robots, or cartoon scales).

---

## 2. Design System Tokens

### 2.1 Color Palette
- **Canvas / Background:** `#F7F7F4` (Calm Warm Alabaster) / `#F0FCF8` (Sage Wash)
- **Primary Surface:** `#FFFFFF` (Crisp Pure White)
- **Surface Dim / Border High:** `#E4E6E1` (Muted Neutral Stone)
- **Primary Text:** `#182321` (Deep Forest Charcoal, WCAG AAA compliant)
- **Secondary Text:** `#68716D` (Muted Slate Green)
- **Primary Brand:** `#245D51` (Heritage Forest Green)
- **Primary Brand Container:** `#02453A` (Deep Pine)
- **Secondary Brand:** `#397C6B` (Rajasthan Sage)
- **Light Accent Surface:** `#E8F0EB` (Soft Mint Container)
- **Warm Accent:** `#C38A53` (Jaipur Sandstone Ochre)
- **Status Success:** `#2E7D32` / `#E8F5E9` (Muted Herb Green)
- **Status Warning:** `#B76E00` / `#FFF3E0` (Restrained Amber)
- **Status Danger / Error:** `#BA1A1A` / `#FFDAD6` (Restrained Crimson)

### 2.2 Typography Hierarchy
- **Editorial / Marketing Headings:** `Newsreader`, optical serif (`400`, `500`, `600`, italic accents).
- **Interface & System UI:** `Manrope` or `Inter`, clean sans-serif (`400`, `500`, `600`, `700`).
- **Numerals & Financials:** `Manrope` tabular figures (`font-variant-numeric: tabular-nums`).

### 2.3 Spacing, Borders & Shadows
- **Base Grid:** 8px system (`space-xs: 4px`, `space-sm: 8px`, `space-md: 16px`, `space-lg: 24px`, `space-xl: 32px`, `space-2xl: 48px`).
- **Border Radius:** Default `4px` (`rounded`), Cards & Modals `12px` (`rounded-xl` / `rounded-2xl`), Pills `9999px` (`rounded-full`).
- **Borders:** Thin, crisp `1px solid #E4E6E1`.
- **Shadows:** Subtle ambient elevation (`0 1px 3px rgba(0,0,0,0.04)`, `0 4px 12px rgba(0,0,0,0.06)`).

---

## 3. Product Roles & Permission Boundaries

1. **Tenant:**
   - Manage active personal lease.
   - Self-record monthly rent payments & store receipts.
   - Upload move-in condition photos & inspection logs.
   - Access private document vault for KYC, lease drafts, and utility bills.
2. **Landlord / Property Manager:**
   - Multi-unit property registry (Rajasthan premises).
   - Create tenancy agreements via step wizard.
   - Review recorded tenant payments and issue receipt acknowledgments.
   - Request documentation and maintain tenant directories.
3. **Verified Advocate Reviewer:**
   - Dedicated legal workspace accessible only to verified Rajasthan Bar Council advocate credentials.
   - Review pending tenancy agreement drafts.
   - Add clause-level legal commentary, request revisions, or grant formal human approval.
4. **Platform Administrator:**
   - User & Role Directory management.
   - Advocate credential verification audit logs.
   - Rajasthan Tenancy template and clause repository.
   - System security and audit logs.

---

## 4. Complete Screen Inventory

| Screen # | Screen Name | Role Scope | Key Functions |
|---|---|---|---|
| **01** | Public Homepage | Public | Hero, Rajasthan badge, 4 Modules (Rent Shield active + 3 Coming Soon), 4-step workflow, 2-sided benefits, 6 tools, disclaimer. |
| **02** | Sign In | Public / Auth | Email & Password, Google SSO, role routing indicator, remember device. |
| **03** | Account Registration | Public / Auth | Form validation, role selector (Tenant, Landlord, Advocate), Rajasthan consent. |
| **04** | Tenant Dashboard | Tenant | Flat 402 Jaipur summary, recorded deposit notice, action items, rent ledger, document vault, activity stream. |
| **05** | Landlord Dashboard | Landlord | Multi-property portfolio, occupancy status, tenant directory, pending drafts, rent collection tracker. |
| **06** | Property Details Form | Landlord / Admin | Structured property registry, Rajasthan city selector, PIN code, ownership documentation. |
| **07** | Create Tenancy Wizard | Landlord / Tenant | 7-step guided workflow with progress bar, clause customizations, draft saving, terms review. |
| **08** | Tenancy Overview | Tenant / Landlord | Complete mutual tenancy profile, recorded terms, lifecycle status, contacts, task checklist. |
| **09** | Document Vault | All Roles | Categorized document storage, access permissions, upload modal with progress, preview drawer. |
| **10** | Agreement Workspace | All Roles | Structured clauses, live PDF draft preview, version history, advocate review status indicator. |
| **11** | Advocate Review Workspace | Advocate | Queue of assigned draft agreements, clause inspection, revision requests, human sign-off action. |
| **12** | Rent Records Ledger | Tenant / Landlord | Manual payment entry form, receipt upload, payment mode (UPI/NEFT), user-recorded disclaimer, export ledger. |
| **13** | Collaboration & Invites | Tenant / Landlord | Invite counterparty via email/phone, link generation, pending/accepted/expired status tracker. |
| **14** | Notifications Center | All Roles | Filtered in-app alerts (tenancy, documents, reviews, invites) with unread counters. |
| **15** | Administration Portal | Admin | User directory, advocate credential verification approvals, template management, audit trails. |
| **16** | Design System & UI States | Showcase | Comprehensive catalog of UI tokens, components, form validation states (Default, Focus, Error, Loading, Success, Disabled, Empty). |

