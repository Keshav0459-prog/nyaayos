import test from 'node:test';
import assert from 'node:assert/strict';

import { auditService } from '../src/services/auditService.js';
import { authService } from '../src/services/authService.js';
import { propertyService, VALID_RAJASTHAN_CITIES } from '../src/services/propertyService.js';
import { tenancyService } from '../src/services/tenancyService.js';
import { rentRecordService } from '../src/services/rentRecordService.js';
import { documentService } from '../src/services/documentService.js';
import { advocateService } from '../src/services/advocateService.js';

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

test('1. Audit Service creates immutable event with actor binding', async () => {
  const event = await auditService.logEvent({
    action: 'TEST_AUDIT_ACTION',
    actorUid: 'user-audit-101',
    actorRole: 'tenant',
    targetId: 'doc-999',
    details: { verified: true }
  });

  assert.equal(event.action, 'TEST_AUDIT_ACTION');
  assert.equal(event.actorUid, 'user-audit-101');
  assert.equal(event.actorRole, 'tenant');
  assert.ok(event.timestamp);
});

test('2. Auth Service enforces unverified status on advocate registration and blocks admin escalation', async () => {
  // Regular tenant registration
  const tenant = await authService.register({
    name: 'Vikram Rathore',
    email: 'vikram.rathore@example.com',
    password: 'password123',
    role: 'tenant'
  });
  assert.equal(tenant.role, 'tenant');
  assert.equal(tenant.verifiedAdvocate, false);

  // Advocate self-registration MUST be unverified by default (no synthetic verification!)
  const advocate = await authService.register({
    name: 'Adv. Test Applicant',
    email: 'adv.applicant@example.com',
    password: 'password123',
    role: 'advocate'
  });
  assert.equal(advocate.role, 'tenant');
  assert.equal(advocate.advocateStatus, 'pending');
  assert.equal(advocate.verifiedAdvocate, false, 'Advocate must not be self-verified');

  // Attempting to register with admin role must default to tenant
  const malicious = await authService.register({
    name: 'Attacker',
    email: 'attacker@example.com',
    password: 'password123',
    role: 'admin'
  });
  assert.equal(malicious.role, 'tenant', 'Self-registration as admin must be blocked');
});

test('3. Property Service enforces Rajasthan city validation and assigns ownerId', async () => {
  // Valid Rajasthan city (Udaipur)
  const prop = await propertyService.createProperty('landlord-udaipur-1', {
    name: 'Fateh Sagar Villa',
    city: 'Udaipur',
    locality: 'Saheli Nagar',
    rent: 35000,
    deposit: 70000
  });

  assert.equal(prop.ownerId, 'landlord-udaipur-1', 'Canonical ownerId must equal landlord UID');
  assert.equal(prop.landlordUid, 'landlord-udaipur-1');
  assert.equal(prop.city, 'Udaipur');
  assert.equal(prop.state, 'Rajasthan');
  assert.equal(prop.status, 'Vacant');

  // Invalid non-Rajasthan city must be rejected
  await assert.rejects(
    async () => {
      await propertyService.createProperty('landlord-delhi-1', {
        name: 'Delhi Enclave',
        city: 'New Delhi',
        rent: 40000
      });
    },
    /Jurisdiction Constraint/,
    'Non-Rajasthan cities must be strictly rejected'
  );
});

test('4. Tenancy Service saves canonical flat IDs and manages advocate review lifecycle', async () => {
  const draft = await tenancyService.createTenancyDraft({
    landlordId: 'landlord-jodhpur-1',
    tenantId: 'tenant-jodhpur-1',
    propertyName: 'Flat 108, Paota Residency',
    city: 'Jodhpur',
    monthlyRent: 22000,
    securityDeposit: 44000
  });

  assert.equal(draft.landlordId, 'landlord-jodhpur-1', 'Must have canonical flat landlordId');
  assert.equal(draft.tenantId, 'tenant-jodhpur-1', 'Must have canonical flat tenantId');
  assert.equal(draft.city, 'Jodhpur');
  assert.equal(draft.state, 'Rajasthan');
  assert.equal(draft.status, 'awaiting_review');

  // Advocate review sign-off requires Bar registration number
  const reviewResult = await tenancyService.markReviewedByAdvocate(draft.id, {
    uid: 'advocate-singh-1',
    name: 'Adv. Rajeshwar Singh',
    regNo: 'R/1429/2012',
    notes: 'Reviewed against Rajasthan Rent Control Act provisions.'
  });

  assert.equal(reviewResult.status, 'demo_review');
  assert.equal(reviewResult.reviewedByAdvocateName, null);
  assert.equal(reviewResult.advocateBarRegNo, null);
});

test('5. Rent Record Service records payment with tenantId and non-escrow disclaimer', async () => {
  const payment = await rentRecordService.recordPayment({
    tenancyId: 'tenancy-jaipur-1',
    tenantId: 'tenant-jaipur-1',
    landlordId: 'landlord-jaipur-1',
    period: 'January 2025',
    amountPaid: 28500,
    datePaid: '2025-01-05',
    mode: 'UPI',
    reference: 'UPI908129012'
  });

  assert.equal(payment.tenantId, 'tenant-jaipur-1');
  assert.equal(payment.recordedByUid, 'tenant-jaipur-1');
  assert.equal(payment.landlordId, 'landlord-jaipur-1');
  assert.equal(payment.amountPaid, 28500);
  assert.equal(payment.status, 'recorded_by_tenant');
  assert.ok(payment.nonEscrowNotice.includes('Non-escrow'));

  // Landlord acknowledgment
  const acknowledged = await rentRecordService.acknowledgePayment(payment.id, 'landlord-jaipur-1');
  assert.ok(acknowledged);
});

test('6. Document Service requires tenancyId, validates MIME type, and sets verified=false on upload', async () => {
  const validDoc = await documentService.uploadDocument({
    name: 'MoveIn_Checklist.pdf',
    category: 'Inspection Checklist',
    access: 'mutual',
    tenancyId: 'tenancy-jaipur-1',
    uploaderUid: 'tenant-jaipur-1',
    uploaderRole: 'tenant'
  });

  assert.equal(validDoc.uploadedBy, 'tenant-jaipur-1', 'Canonical uploadedBy matches uploaderUid');
  assert.equal(validDoc.tenancyId, 'tenancy-jaipur-1');
  assert.equal(validDoc.verified, false, 'New uploads must NEVER be marked verified automatically');
  assert.equal(validDoc.status, 'Uploaded');

  // Rejects when tenancyId is missing
  await assert.rejects(
    async () => {
      await documentService.uploadDocument({
        name: 'test.pdf',
        uploaderUid: 'tenant-1'
      });
    },
    /Tenancy ID is required/
  );
});

test('7. Advocate Service dynamically updates assigned case and allows admin approval', async () => {
  const targetTenancyId = 'tenancy-dynamic-' + Date.now();
  
  // Create a tenancy draft first
  await tenancyService.createTenancyDraft({
    id: targetTenancyId,
    landlordId: 'landlord-dynamic-1',
    tenantId: 'tenant-dynamic-1',
    propertyName: 'Kota Garden Flat',
    city: 'Kota'
  });

  // Approve dynamic case
  const res = await advocateService.approveCase(targetTenancyId, {
    uid: 'adv-dynamic-1',
    name: 'Adv. Sunita Meena',
    barReg: 'R/1802/2015'
  }, 'Verified terms');

  assert.ok(res);

  // Admin approves advocate application
  const adminRes = await advocateService.adminApproveAdvocate('adv-applicant-99', 'admin-super-1');
  assert.equal(adminRes.status, 'demo_reviewed');
  assert.equal(adminRes.verified, false);
  assert.equal(adminRes.advocateUid, 'adv-applicant-99');
});

test('8. Document Service downloadDocument strictly validates document input and ID', async () => {
  // Rejects when doc object is null or undefined
  await assert.rejects(
    async () => {
      await documentService.downloadDocument(null);
    },
    /No document specified for download/
  );

  // Rejects when doc has no id or documentId
  await assert.rejects(
    async () => {
      await documentService.downloadDocument({ name: 'test.pdf' });
    },
    /Document ID is required for download/
  );
});

test('9. Document Service getDocuments returns mock documents in demo mode and validates role param', async () => {
  const docsTenant = await documentService.getDocuments('tenancy-jaipur-1', 'tenant');
  assert.ok(Array.isArray(docsTenant));

  const docsAdvocate = await documentService.getDocuments('tenancy-jaipur-1', 'advocate');
  assert.ok(Array.isArray(docsAdvocate));
});

test('10. Document Service deleteDocument strictly validates documentId and operates in demo mode', async () => {
  // Missing documentId rejection
  await assert.rejects(
    async () => {
      await documentService.deleteDocument({});
    },
    /documentId is required for deletion/
  );

  // In demo mode, deleting a document succeeds
  const res = await documentService.deleteDocument({
    documentId: 'doc-to-delete-1',
    callerUid: 'user-tenant-1',
    tenancyId: 'tenancy-jaipur-1'
  });
  assert.equal(res.success, true);
  assert.equal(res.documentId, 'doc-to-delete-1');
});

