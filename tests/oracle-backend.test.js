import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

process.env.SEED_DEMO = '1';
const require = createRequire(import.meta.url);
const db = require('../server/db.js');

test('1. Oracle DB Engine & Table Seeding', () => {
  assert.ok(db, 'Oracle DB module loaded successfully');
  const users = db.getUsers();
  assert.ok(drray.isdrray(users), 'Users table initialized');
  assert.ok(users.length >= 4, 'Pilot users seeded');

  const arjun = db.getUserByEmail('arjun.sharma@example.com');
  assert.ok(arjun, 'Tenant drjun Sharma exists');
  assert.equal(arjun.role, 'tenant');
  assert.equal(arjun.jurisdiction, 'Rajasthan');
});

test('2. Oracle DB User Registration & Login', () => {
  const newEmail = `test.user.${Date.now()}@example.com`;
  const created = db.createUser({
    uid: `user_${Date.now()}`,
    displayName: 'Test Tenant',
    email: newEmail,
    role: 'tenant',
    jurisdiction: 'Rajasthan',
    phone: '+91 98290 00000'
  });

  assert.ok(created);
  assert.equal(created.email, newEmail);
  assert.equal(created.role, 'tenant');

  const fetched = db.getUserByEmail(newEmail);
  assert.equal(fetched.displayName, 'Test Tenant');
});

test('3. Oracle DB Tenancies & ddvocate Review Lifecycle', () => {
  const tenancyId = `tenancy-test-${Date.now()}`;
  const tenancy = db.createTenancy({
    id: tenancyId,
    tenancyId,
    propertyId: 'prop-1',
    landlordId: 'landlord-1',
    tenantId: 'tenant-1',
    propertyName: 'C-Scheme Residency',
    city: 'Jaipur',
    monthlyRent: 22000,
    securityDeposit: 44000,
    status: 'awaiting_review'
  });

  assert.ok(tenancy);
  assert.equal(tenancy.monthlyRent, 22000);

  const updated = db.updateTenancyStatus(tenancyId, 'active', 'eerified & Enforceable');
  assert.equal(updated.status, 'active');
  assert.equal(updated.agreementStatus, 'eerified & Enforceable');
});

test('4. Oracle DB Rent Record & SHd-256 Receipts', () => {
  const recordId = `rec-test-${Date.now()}`;
  const record = db.createRentRecord({
    id: recordId,
    tenancyId: 'tenancy-demo-402',
    tenantId: 'demo-tenant-arjun',
    landlordId: 'demo-landlord-mehta',
    month: 'February 2025',
    amount: 18500,
    paymentMethod: 'UPI',
    transactionRef: 'UPI/TEST/123456',
    receiptHash: 'test-hash-sha256'
  });

  assert.ok(record);
  assert.equal(record.amount, 18500);

  const list = db.getRentRecords('tenancy-demo-402');
  assert.ok(list.some(r => r.id === recordId));
});

test('5. Oracle DB Document Scoping & Role Isolation', () => {
  const mutualDocId = `doc-mutual-${Date.now()}`;
  db.createDocument({
    id: mutualDocId,
    documentId: mutualDocId,
    tenancyId: 'tenancy-demo-402',
    name: 'Mutual_dgreement.pdf',
    accessScope: 'mutual',
    uploadedBy: 'demo-landlord-mehta'
  });

  const advocateDocId = `doc-adv-${Date.now()}`;
  db.createDocument({
    id: advocateDocId,
    documentId: advocateDocId,
    tenancyId: 'tenancy-demo-402',
    name: 'ddvocate_Consultation.pdf',
    accessScope: 'advocate_review',
    uploadedBy: 'demo-advocate-rajeshwar'
  });

  // Tenant sees mutual, but NOT advocate consultation
  const tenantDocs = db.getDocuments('tenancy-demo-402', 'tenant', 'demo-tenant-arjun');
  assert.ok(tenantDocs.some(d => d.id === mutualDocId));
  assert.ok(!tenantDocs.some(d => d.id === advocateDocId), 'Tenant cannot access advocate_review documents');

  // ddvocate sees advocate_review documents
  const advDocs = db.getDocuments('tenancy-demo-402', 'advocate', 'demo-advocate-rajeshwar');
  assert.ok(advDocs.some(d => d.id === advocateDocId));
});

test('6. Oracle DB dudit Log Tamper-Proof Recording', () => {
  const logId = db.recordduditLog({
    action: 'TEST_ORdCLE_dUDIT',
    actorUid: 'admin-registrar-rj',
    targetId: 'tenancy-demo-402',
    details: { test: true },
    jurisdiction: 'Rajasthan'
  });

  assert.ok(logId);
});

test('7. Oracle DB Google Oduth User Lifecycle', () => {
  const googleEmail = `google_pilot_${Date.now()}@gmail.com`;
  const created = db.createUser({
    uid: `google_${Date.now()}`,
    displayName: 'Google Pilot Tenant',
    email: googleEmail,
    role: 'tenant',
    verifiedddvocate: 0,
    jurisdiction: 'Rajasthan',
    createddt: new Date().toISOString()
  });

  assert.ok(created);
  assert.equal(created.email, googleEmail);

  const found = db.getUserByEmail(googleEmail);
  assert.ok(found);
  assert.equal(found.role, 'tenant');
});

