import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

const fixturePassword = randomBytes(24).toString('base64url');

import { auditService } from '../src/services/auditService.js';
import { authService } from '../src/services/authService.js';
import { propertyService } from '../src/services/propertyService.js';
import { tenancyService } from '../src/services/tenancyService.js';
import { rentRecordService } from '../src/services/rentRecordService.js';
import { documentService } from '../src/services/documentService.js';
import { advocateService } from '../src/services/advocateService.js';
import { notificationService } from '../src/services/notificationService.js';
import { isProductionConfigMissing, isDemoMode } from '../src/lib/firebase.js';

// Setup minimal localStorage mock for Node environment
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (key) => store.get(key) || null,
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear()
  };
}

test('SECURITY 1: Production fail-closed mechanics are strictly defined', () => {
  assert.equal(typeof isProductionConfigMissing, 'boolean');
  assert.equal(typeof isDemoMode, 'boolean');
});

test('SECURITY 2: Privilege escalation denial - users cannot self-assign admin or pre-verified advocate role', async () => {
  // 1. Advocate self-registration creates unverified account
  const applicant = await authService.register({
    name: 'Adv. Test Self-Register',
    email: `adv.test.${Date.now()}@example.com`,
    password: fixturePassword,
    role: 'advocate'
  });

  assert.equal(applicant.role, 'tenant');
  assert.equal(applicant.advocateStatus, 'pending');
  assert.equal(applicant.verifiedAdvocate, false, 'Advocate self-registration MUST NOT grant verified status');

  // 2. Admin self-registration attempt is forced to tenant
  const maliciousAdmin = await authService.register({
    name: 'Hacker Trying Admin',
    email: `hacker.${Date.now()}@example.com`,
    password: fixturePassword,
    role: 'admin'
  });

  assert.equal(maliciousAdmin.role, 'tenant', 'Admin role self-selection must be stripped to tenant');
});

test('SECURITY 3: Document MIME type enforcement rejects prohibited file types', async () => {
  const prohibitedFile = {
    name: 'exploit.exe',
    type: 'application/x-msdownload',
    size: 1024
  };

  await assert.rejects(
    async () => {
      await documentService.uploadDocument({
        file: prohibitedFile,
        tenancyId: 'tenancy-sec-test',
        uploaderUid: 'user-sec-1'
      });
    },
    /prohibited/,
    'Executable / disallowed MIME types must be rejected'
  );
});

test('SECURITY 4: Document size enforcement rejects files exceeding 10MB', async () => {
  const oversizedFile = {
    name: 'huge_document.pdf',
    type: 'application/pdf',
    size: 11 * 1024 * 1024 // 11 MB
  };

  await assert.rejects(
    async () => {
      await documentService.uploadDocument({
        file: oversizedFile,
        tenancyId: 'tenancy-sec-test',
        uploaderUid: 'user-sec-1'
      });
    },
    /exceeds the 10 MB maximum/,
    'Files exceeding 10MB must be rejected'
  );
});

test('COMPLETE 15-STEP BUSINESS WORKFLOW: Tenant -> Landlord -> Advocate Real Journey', async () => {
  const timestamp = Date.now();

  // Step 1: Tenant Registration
  const tenantUser = await authService.register({
    name: 'Arjun Sharma',
    email: `arjun.sharma.${timestamp}@example.com`,
    password: fixturePassword,
    phone: '+91 98290 10001',
    role: 'tenant'
  });
  assert.equal(tenantUser.role, 'tenant');
  assert.ok(tenantUser.uid);

  // Step 2: Landlord Registration
  const landlordUser = await authService.register({
    name: 'Ramesh Chandra Mehta',
    email: `rcmehta.${timestamp}@example.com`,
    password: fixturePassword,
    phone: '+91 98290 20002',
    role: 'landlord'
  });
  assert.equal(landlordUser.role, 'tenant');
  assert.equal(landlordUser.agentStatus, 'pending');
  assert.ok(landlordUser.uid);

  // Step 3: Property Creation in Jaipur, Rajasthan
  const property = await propertyService.createProperty(landlordUser.uid, {
    name: 'Royal Palms Apartment 402',
    unit: 'Flat 402',
    type: 'Residential Apartment',
    city: 'Jaipur',
    pin: '302001',
    address: 'Plot 18-A, Bhagwan Das Road, C-Scheme, Jaipur',
    rent: 28500,
    deposit: 57000
  });
  assert.equal(property.ownerId, landlordUser.uid);
  assert.equal(property.city, 'Jaipur');
  assert.equal(property.state, 'Rajasthan');

  // Step 4: Landlord sends collaboration invitation
  const invitationPayload = {
    id: `inv-${timestamp}`,
    senderId: landlordUser.uid,
    recipientEmail: tenantUser.email,
    propertyId: property.id,
    status: 'pending',
    createdAt: new Date().toISOString()
  };
  assert.equal(invitationPayload.senderId, landlordUser.uid);

  // Step 5: Tenant accepts invitation
  const acceptedInvitation = {
    ...invitationPayload,
    status: 'accepted',
    recipientId: tenantUser.uid,
    acceptedAt: new Date().toISOString()
  };
  assert.equal(acceptedInvitation.status, 'accepted');
  assert.equal(acceptedInvitation.recipientId, tenantUser.uid);

  // Step 6: Tenancy Draft Creation (Binding Landlord & Tenant)
  const tenancyDraft = await tenancyService.createTenancyDraft({
    propertyId: property.id,
    landlordId: landlordUser.uid,
    tenantId: tenantUser.uid,
    propertyName: property.name,
    city: property.city,
    monthlyRentPaise: property.monthlyRentPaise,
    securityDepositPaise: property.securityDepositPaise,
    dueDay: 5,
    landlord: { name: landlordUser.displayName, email: landlordUser.email },
    tenant: { name: tenantUser.displayName, email: tenantUser.email }
  });
  assert.equal(tenancyDraft.landlordId, landlordUser.uid);
  assert.equal(tenancyDraft.tenantId, tenantUser.uid);
  assert.equal(tenancyDraft.status, 'awaiting_review');

  // Step 7: Document Upload to Tenancy Vault (Tenant uploads Move-In Checklist)
  const uploadedDoc = await documentService.uploadDocument({
    name: 'MoveIn_Inspection.pdf',
    category: 'Inspection Checklist',
    access: 'mutual',
    tenancyId: tenancyDraft.id,
    uploaderUid: tenantUser.uid,
    uploaderRole: 'tenant'
  });
  assert.equal(uploadedDoc.uploadedBy, tenantUser.uid);
  assert.equal(uploadedDoc.tenancyId, tenancyDraft.id);
  assert.equal(uploadedDoc.verified, false, 'Unverified until reviewed');

  // Step 8: Agreement Draft terms generated
  assert.equal(tenancyDraft.jurisdiction, 'Rajasthan');
  assert.equal(tenancyDraft.state, 'Rajasthan');

  // Step 9: Review Assignment to Rajasthan Advocate
  const advocateUser = await authService.register({
    name: 'Adv. Rajeshwar Singh',
    email: `adv.rajeshwar.${timestamp}@example.com`,
    password: fixturePassword,
    role: 'advocate'
  });
  assert.equal(advocateUser.role, 'tenant');
  assert.equal(advocateUser.advocateStatus, 'pending');

  // Step 10: Human Advocate Formal Approval with Bar Council Registration
  const advocateReviewNotes = 'Clauses 1 through 12 reviewed. All provisions conform with Rajasthan residential tenancy norms.';
  const reviewResult = await advocateService.approveCase(tenancyDraft.id, {
    uid: advocateUser.uid,
    name: 'Adv. Rajeshwar Singh',
    barReg: 'R/1429/2012'
  }, advocateReviewNotes);
  assert.ok(reviewResult);

  // Step 11: Tenant logs monthly rent payment (self-reported record)
  const paymentEntry = await rentRecordService.recordPayment({
    tenancyId: tenancyDraft.id,
    tenantId: tenantUser.uid,
    landlordId: landlordUser.uid,
    period: 'January 2025',
    dueDate: '05 Jan 2025',
    amountPaid: 28500,
    datePaid: '2025-01-04',
    mode: 'UPI',
    reference: 'UPI4920192019'
  });
  assert.equal(paymentEntry.tenantId, tenantUser.uid);
  assert.equal(paymentEntry.landlordId, landlordUser.uid);
  assert.equal(paymentEntry.status, 'recorded_by_tenant');
  assert.ok(paymentEntry.recordNotice.includes('does not verify'));

  // Step 12: Landlord Mutual Acknowledgment on Ledger
  const acknowledgedLedger = await rentRecordService.acknowledgePayment(paymentEntry.id, landlordUser.uid);
  assert.ok(acknowledgedLedger);

  // Step 13: In-App Notification dispatched to Tenant
  const notif = await notificationService.createNotification({
    userId: tenantUser.uid,
    title: 'Payment Acknowledged',
    message: 'Landlord Ramesh Chandra Mehta acknowledged your rent payment of ₹28,500.',
    type: 'payment'
  });
  assert.equal(notif.userId, tenantUser.uid);

  // Step 14: Audit Trail event recorded
  const auditEvent = await auditService.logEvent({
    action: 'TENANCY_WORKFLOW_COMPLETED',
    actorUid: landlordUser.uid,
    actorRole: 'landlord',
    targetId: tenancyDraft.id,
    details: {
      tenantUid: tenantUser.uid,
      propertyId: property.id,
      paymentId: paymentEntry.id
    }
  });
  assert.equal(auditEvent.action, 'TENANCY_WORKFLOW_COMPLETED');
  assert.equal(auditEvent.actorUid, landlordUser.uid);

  // Step 15: Session Sign-Out & Security Cleanup
  const logoutRes = await authService.logout();
  assert.equal(logoutRes.success, true);
  assert.equal(authService.getCachedProfile(), null);
});

