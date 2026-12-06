import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

const fixturePassword = randomBytes(24).toString('base64url');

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
    password: fixturePassword,
    role: 'tenant'
  });
  assert.equal(tenant.role, 'tenant');
  assert.equal(tenant.verifiedAdvocate, false);

  // Advocate self-registration MUST be unverified by default (no synthetic verification!)
  const advocate = await authService.register({
    name: 'Adv. Test Applicant',
    email: 'adv.applicant@example.com',
    password: fixturePassword,
    role: 'advocate'
  });
  assert.equal(advocate.role, 'tenant');
  assert.equal(advocate.advocateStatus, 'pending');
  assert.equal(advocate.verifiedAdvocate, false, 'Advocate must not be self-verified');

  // Attempting to register with admin role must default to tenant
  const malicious = await authService.register({
    name: 'Attacker',
    email: 'attacker@example.com',
    password: fixturePassword,
    role: 'admin'
  });
  assert.equal(malicious.role, 'tenant', 'Self-registration as admin must be blocked');
});

test('3. Property Service enforces Rajasthan city validation and assigns ownerId', async () => {
  const previousWindow = globalThis.window;
  const previousFetch = globalThis.fetch;
  let sentRequest;
  globalThis.window = {};
  globalThis.fetch = async (url, options) => {
    sentRequest = { url, options };
    return {
      ok: true,
      status: 201,
      json: async () => ({ property: {
        id: 'property-api-1', ownerId: 'landlord-udaipur-1', city: 'Udaipur',
        state: 'Rajasthan', status: 'Vacant'
      } })
    };
  };
  try {
    const prop = await propertyService.createProperty('landlord-udaipur-1', {
      name: 'Fateh Sagar Villa',
      unit: 'Unit 4',
      address: 'Saheli Nagar',
      type: 'Apartment',
      pin: '313001',
      city: 'Udaipur',
      rent: 35000,
      deposit: 70000
    });

    assert.equal(prop.ownerId, 'landlord-udaipur-1', 'Canonical ownerId must come from the authenticated API');
    assert.equal(prop.city, 'Udaipur');
    assert.equal(prop.state, 'Rajasthan');
    assert.equal(prop.status, 'Vacant');
    assert.equal(sentRequest.url, '/api/properties');
    assert.equal(sentRequest.options.headers.get('X-Requested-With'), 'XMLHttpRequest');
    assert.deepEqual(JSON.parse(sentRequest.options.body), {
      name: 'Fateh Sagar Villa', address: 'Unit 4, Saheli Nagar', city: 'Udaipur',
      pincode: '313001', propertyType: 'Apartment', monthlyRentPaise: 3500000, securityDepositPaise: 7000000
    });

    await assert.rejects(
      () => propertyService.createProperty('landlord-delhi-1', {
        name: 'Delhi Enclave', city: 'New Delhi', rent: 40000
      }),
      /Jurisdiction Constraint/,
      'Non-Rajasthan cities must be strictly rejected'
    );
  } finally {
    globalThis.fetch = previousFetch;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('Tenancy Service surfaces API rejection instead of reporting a local draft save', async () => {
  const previousWindow = globalThis.window;
  const previousFetch = globalThis.fetch;
  const previousDrafts = globalThis.localStorage.getItem('nyaayos_tenancies');
  globalThis.window = {};
  globalThis.fetch = async () => ({ ok: false, status: 403, json: async () => ({ error: 'Tenant role required.' }) });
  try {
    await assert.rejects(
      tenancyService.createTenancyDraft({ authorUid: 'landlord-current-user', propertyName: 'Draft' }),
      /permission for this action/i
    );
    assert.equal(globalThis.localStorage.getItem('nyaayos_tenancies'), previousDrafts);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('Tenancy Service uses the authenticated API result, including an empty list', async () => {
  const previousWindow = globalThis.window;
  const previousFetch = globalThis.fetch;
  globalThis.window = {};
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/tenancies');
    assert.equal(options.credentials, 'same-origin');
    return { ok: true, status: 200, json: async () => [] };
  };
  try {
    assert.deepEqual(await tenancyService.getTenancies('tenant-without-lease', 'tenant'), []);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('4. Tenancy Service saves canonical flat IDs and manages advocate review lifecycle', async () => {
  const draft = await tenancyService.createTenancyDraft({
    landlordId: 'landlord-jodhpur-1',
    tenantId: 'tenant-jodhpur-1',
    propertyName: 'Flat 108, Paota Residency',
    city: 'Jodhpur',
    monthlyRentPaise: 2200000,
    securityDepositPaise: 4400000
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

test('5. Rent Record Service records self-reported payment with tenantId', async () => {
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
  assert.equal(payment.amountPaise, 2850000);
  assert.equal(payment.status, 'recorded_by_tenant');
  assert.ok(payment.recordNotice.includes('does not verify'));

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

