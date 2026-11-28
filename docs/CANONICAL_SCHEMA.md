# Legacy proposal: Firebase schema (not active in this checkout)

> This document describes a proposed Firebase model only. The current application uses Express and SQLite; no Firebase project, rules, or functions are configured. Do not use this document as an implementation or security source unless a separately approved migration begins.
**Jurisdiction:** Rajasthan, India (Active Module: Rent Shield)
**Enforcement:** authoritatively validated by `firestore.rules` and `storage.rules`.

---

## 1. Collections Overview

### 1.1 `users`
Authoritative user identity records. User role and verification status cannot be changed by the user themselves.

```typescript
interface UserProfile {
  uid: string;                 // Matches Firebase Auth UID
  displayName: string;         // User's full name
  email: string;               // User's email
  phone?: string;              // Contact number
  role: 'tenant' | 'landlord' | 'advocate' | 'admin';
  verifiedAdvocate: boolean;   // true ONLY after human admin verification
  jurisdiction: 'Rajasthan';   // Current operational scope
  createdAt: string;           // ISO 8601 string
  serverTimestamp?: any;       // Firestore ServerTimestamp
}
```

**Security Invariants:**
- `read`: User can read only their own profile (`request.auth.uid == userId`) or Admin.
- `create`: User can create only their own document on registration; `role` in `['tenant', 'landlord', 'advocate']`; `verifiedAdvocate` MUST be `false` or absent.
- `update`: Self-updates permitted for basic details, but `role` and `verifiedAdvocate` are protected from modification by the user. Admin can update any field.
- `delete`: Admin only.

---

### 1.2 `properties`
Residential properties in Rajasthan registered by landlords.

```typescript
interface PropertyRecord {
  propertyId: string;          // Firestore Document ID
  ownerId: string;             // UID of the landlord who owns the property
  landlordUid: string;         // Alias identical to ownerId for backward compatibility
  name: string;                // Property moniker (e.g. "Flat 402, Royal Palms")
  unit?: string;               // Flat / Door / Unit number
  type: string;                // e.g. "Residential Apartment"
  locality: string;            // e.g. "C-Scheme"
  address: string;             // Detailed street address
  city: string;                // Validated Rajasthan city
  state: 'Rajasthan';          // Strictly enforced
  pin: string;                 // 6-digit postal code
  rent: number;                // Monthly rent in INR
  deposit: number;             // Recorded security deposit in INR (Non-escrow)
  status: 'Vacant' | 'Tenanted';
  createdAt: string;
  serverTimestamp?: any;
}
```

**Security Invariants:**
- `read`: Authorised owner (`resource.data.ownerId == request.auth.uid`) or Tenancy participant or Admin.
- `create`: Authenticated user with `getUserRole() in ['landlord', 'admin']` and `request.resource.data.ownerId == request.auth.uid`.
- `update / delete`: Property owner (`resource.data.ownerId == request.auth.uid`) or Admin.

---

### 1.3 `tenancies`
Tenancy dossiers binding Landlord, Tenant, and assigned Reviewing Advocate.

```typescript
interface TenancyRecord {
  tenancyId: string;           // Unique tenancy identifier
  propertyId: string;          // Reference to properties collection
  landlordId: string;          // UID of landlord
  tenantId: string;            // UID of tenant
  assignedAdvocateId?: string; // UID of assigned Bar Council advocate
  jurisdiction: 'Rajasthan';   // Strictly Rajasthan courts
  status: 'draft' | 'awaiting_review' | 'changes_requested' | 'reviewed_by_advocate' | 'active' | 'terminated';
  monthlyRent: number;         // Monthly rent in INR
  securityDeposit: number;     // User-recorded non-escrow security deposit
  dueDay: number;              // Rent due day of month (e.g. 5)
  startDate: string;           // Agreement start date
  endDate: string;             // Agreement end date
  createdAt: string;
  serverTimestamp?: any;
}
```

**Security Invariants:**
- `read`: Participants (`request.auth.uid in [resource.data.landlordId, resource.data.tenantId, resource.data.assignedAdvocateId]`), or verified advocates when status is `'awaiting_review'`, or Admin.
- `create`: Landlord (`request.resource.data.landlordId == request.auth.uid`).
- `update`: Participants with restricted fields (parties cannot arbitrarily alter `landlordId`, `tenantId`, or `assignedAdvocateId`). Advocate updates restricted to review status and notes.
- `delete`: Admin only.

---

### 1.4 `documents`
Metadata records for uploaded tenancy documents stored in Firebase Storage.

```typescript
interface DocumentMetadata {
  documentId: string;          // Document ID
  tenancyId: string;           // Tenancy reference
  uploadedBy: string;          // UID of uploader (request.auth.uid)
  accessScope: 'mutual' | 'private' | 'advocate_review';
  storagePath: string;         // Path in Firebase Storage
  name: string;                // Original filename
  category: string;            // 'Draft Agreement', 'Identity / KYC', 'Rent Receipt', etc.
  size: string;                // e.g. "1.8 MB"
  verified: boolean;           // Initially false until reviewed
  createdAt: string;
  serverTimestamp?: any;
}
```

**Security Invariants:**
- `read`: Uploader (`resource.data.uploadedBy == request.auth.uid`), tenancy participants if `accessScope == 'mutual'`, verified advocate if `accessScope in ['mutual', 'advocate_review']`, or Admin.
- `create`: Authenticated uploader (`request.resource.data.uploadedBy == request.auth.uid`).
- `update / delete`: Uploader or Admin.

---

### 1.5 `rentRecords`
Self-reported, non-escrow payment ledger entries between tenant and landlord.

```typescript
interface RentPaymentRecord {
  recordId: string;
  tenancyId: string;
  tenantId: string;            // Must match uploader (tenant)
  landlordId: string;          // Tenancy landlord
  recordedByUid: string;       // Matches tenantId on creation
  amountPaid: number;          // Rent amount in INR
  period: string;              // e.g. "January 2025"
  dueDate: string;
  datePaid: string;
  mode: 'UPI' | 'Bank Transfer' | 'Cheque' | 'Cash';
  reference: string;           // Transaction ID / Reference
  status: 'recorded_by_tenant' | 'acknowledged_by_landlord';
  acknowledgedByUid?: string;  // Landlord UID upon acknowledgment
  receiptFile?: string;
  nonEscrowNotice: string;     // Standard legal disclaimer
  createdAt: string;
  serverTimestamp?: any;
}
```

**Security Invariants:**
- `read`: Tenant (`resource.data.tenantId == request.auth.uid`), Landlord (`resource.data.landlordId == request.auth.uid`), or Admin.
- `create`: Tenant (`request.resource.data.tenantId == request.auth.uid` && `request.resource.data.recordedByUid == request.auth.uid`).
- `update`: Landlord can acknowledge (`request.auth.uid == resource.data.landlordId` with state transition to `'acknowledged_by_landlord'`). Tenant can update pending record details.
- `delete`: Admin only.

---

### 1.6 `notifications`
In-app user notifications.

```typescript
interface NotificationItem {
  notificationId: string;
  userId: string;              // Target user UID (strictly private)
  title: string;
  message: string;
  type: 'system' | 'advocate' | 'payment' | 'invitation';
  read: boolean;
  createdAt: string;
  serverTimestamp?: any;
}
```

**Security Invariants:**
- `read`: Recipient only (`resource.data.userId == request.auth.uid`).
- `create`: Authenticated system / service operations.
- `update`: Recipient updating `read` flag only (`request.resource.data.diff(resource.data).affectedKeys().hasOnly(['read'])`).
- `delete`: Recipient or Admin.

---

### 1.7 `advocateVerifications`
Applications submitted by licensed advocates for Rajasthan Bar Council verification.

```typescript
interface AdvocateVerificationApplication {
  verificationId: string;
  advocateId: string;          // Advocate UID (request.auth.uid)
  name: string;
  barRegNo: string;            // e.g. "R/1429/2012"
  court: string;               // e.g. "Rajasthan High Court (Jaipur Bench)"
  status: 'pending' | 'approved' | 'rejected';
  reviewedByAdminId?: string;  // Admin UID who processed
  notes?: string;
  createdAt: string;
  serverTimestamp?: any;
}
```

**Security Invariants:**
- `read`: Applicant advocate (`resource.data.advocateId == request.auth.uid`) or Admin.
- `create`: Authenticated advocate (`request.resource.data.advocateId == request.auth.uid` with status `'pending'`).
- `update / delete`: Admin only.

---

### 1.8 `auditLogs`
Immutable append-only operational audit log.

```typescript
interface AuditLogEntry {
  logId: string;
  actorUid: string;            // Strictly matching request.auth.uid
  actorRole: string;           // Authoritative role of the actor
  action: string;              // e.g. "PROPERTY_REGISTERED", "ADVOCATE_REVIEW_COMPLETED"
  targetId: string;
  details: Record<string, any>;
  timestamp: string;           // ISO 8601
  serverTimestamp?: any;       // Firestore ServerTimestamp
}
```

**Security Invariants:**
- `read`: Admin only.
- `create`: Authenticated user where `actorUid == request.auth.uid`.
- `update / delete`: `false` (Strictly prohibited).

---

## 2. Firebase Storage Schema

### Paths & Permissions
1. `/tenancies/{tenancyId}/{fileName}`
   - **MIME Types:** `application/pdf`, `image/jpeg`, `image/png`
   - **Max Size:** 10 MB
   - **Metadata required:** `customMetadata: { uploaderUid: request.auth.uid, tenancyId: tenancyId }`
   - **Read:** Authorized tenancy participants or verified advocate.
   - **Delete:** Original uploader only (`resource.metadata.uploaderUid == request.auth.uid`).

2. `/users/{userId}/{fileName}`
   - **Read / Write / Delete:** Document owner only (`request.auth.uid == userId`).

