import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes } from 'node:crypto';
import request from 'supertest';

const testDataDir = mkdtempSync(path.join(os.tmpdir(), 'nyaayos-http-'));
process.env.SESSION_SECRET = randomBytes(48).toString('base64url');
process.env.DATA_DIR = testDataDir;
process.env.STORAGE_DIR = path.join(testDataDir, 'storage');
process.env.SEED_DEMO = '1';
process.env.APP_ORIGIN = 'https://nyaayos.test';

const require = createRequire(import.meta.url);
const app = require('../server/server.js');
const db = require('../server/db.js');
const auth = require('../server/auth.js');
app.get('/__test/client-ip', (req, res) => res.json({ ip: req.ip }));
const ipRoute = app._router.stack.pop();
app._router.stack.splice(app._router.stack.length - 2, 0, ipRoute);

after(() => {
  db.close();
  rmSync(testDataDir, { recursive: true, force: true });
});

test('real HTTP middleware rejects foreign Origin and missing X-Requested-With', async () => {
  const foreignOrigin = await request(app)
    .post('/api/auth/register')
    .set('Origin', 'https://attacker.invalid')
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({});
  assert.equal(foreignOrigin.status, 403);

  const missingHeader = await request(app)
    .post('/api/auth/register')
    .set('Origin', 'https://nyaayos.test')
    .send({});
  assert.equal(missingHeader.status, 403);
});

test('real HTTP API rejects anonymous access and includes security headers', async () => {
  const anonymous = await request(app).get('/api/tenancies');
  assert.equal(anonymous.status, 401);

  const health = await request(app).get('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.headers['x-content-type-options'], 'nosniff');
  assert.equal(health.headers['x-frame-options'], 'DENY');
  assert.equal(health.headers['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.match(health.headers['content-security-policy'], /frame-ancestors 'none'/);
  assert.equal(health.headers['x-powered-by'], undefined);
});

test('every registered protected API route rejects anonymous HTTP requests', async () => {
  const publicRoutes = new Set([
    'GET /api/health',
    'POST /api/auth/login',
    'POST /api/auth/register',
    'POST /api/auth/google',
    'GET /api/auth/google',
    'GET /api/auth/google/callback',
    'GET /api/auth/oracle',
    'GET /api/auth/oracle/callback',
    'POST /api/auth/logout',
    'POST /api/waitlist-notify'
  ]);
  const protectedRoutes = app._router.stack.flatMap(layer => {
    if (!layer.route || typeof layer.route.path !== 'string' || !layer.route.path.startsWith('/api/')) return [];
    return Object.entries(layer.route.methods)
      .filter(([, enabled]) => enabled)
      .map(([method]) => ({ method: method.toUpperCase(), path: layer.route.path }))
      .filter(route => !publicRoutes.has(`${route.method} ${route.path}`));
  });
  assert.ok(protectedRoutes.length > 0);

  for (const route of protectedRoutes) {
    const target = route.path.replace(/:([A-Za-z][A-Za-z0-9_]*)/g, 'authorization-matrix-id');
    let call = request(app)[route.method.toLowerCase()](target);
    if (route.method !== 'GET') {
      call = call.set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest').send({});
    }
    const response = await call;
    assert.equal(response.status, 401, `anonymous ${route.method} ${route.path} should be rejected`);
  }
});

test('X-Forwarded-For resolves through the configured single trusted proxy hop', async () => {
  assert.equal(app.get('trust proxy'), 1);
  const response = await request(app)
    .get('/__test/client-ip')
    .set('X-Forwarded-For', '198.51.100.44');
  assert.equal(response.status, 200);
  assert.equal(response.body.ip, '198.51.100.44');
});

test('real HTTP property registration persists only server-owned fields for the verified landlord', async () => {
  const landlord = db.createUser({
    uid: `landlord-property-${randomBytes(8).toString('hex')}`,
    displayName: 'Property API Test',
    email: `property-${randomBytes(8).toString('hex')}@example.test`,
    passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')),
    phone: '',
    role: 'landlord',
    agentStatus: 'approved'
  });
  assert.equal(landlord.role, 'landlord');
  assert.equal(landlord.agentStatus, 'approved');
  const cookie = `nyaayos_session=${auth.signSession(landlord)}`;
  const created = await request(app)
    .post('/api/properties')
    .set('Cookie', cookie)
    .set('Origin', 'https://nyaayos.test')
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({
      name: 'HTTP property workflow',
      address: 'Unit 4, Saheli Nagar',
      city: 'Udaipur',
      pincode: '313001',
      propertyType: 'Apartment',
      monthlyRentPaise: 3500000,
      securityDepositPaise: 7000000,
      ownerId: 'attacker-controlled'
    });
  assert.equal(created.status, 400, 'client-supplied ownership fields must be rejected');

  const saved = await request(app)
    .post('/api/properties')
    .set('Cookie', cookie)
    .set('Origin', 'https://nyaayos.test')
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({ name: 'HTTP property workflow', address: 'Unit 4, Saheli Nagar', city: 'Udaipur', pincode: '313001', propertyType: 'Apartment', monthlyRentPaise: 3500000, securityDepositPaise: 7000000 });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.property.ownerId, landlord.uid);
  assert.equal(saved.body.property.monthlyRentPaise, 3500000);
  assert.equal(saved.body.property.monthlyRent, undefined);
  assert.equal(db.getProperties(landlord.uid).some(property => property.id === saved.body.property.id), true);

  const list = await request(app).get('/api/properties').set('Cookie', cookie);
  assert.equal(list.status, 200);
  assert.equal(list.body.some(property => property.id === saved.body.property.id), true);

  const tenantCookie = `nyaayos_session=${auth.signSession(db.getUserById('demo-tenant-arjun'))}`;
  const adminCookie = `nyaayos_session=${auth.signSession(db.getUserById('admin-registrar-rj'))}`;
  const advocateCookie = `nyaayos_session=${auth.signSession(db.getUserById('demo-advocate-rajeshwar'))}`;
  const tenantProperties = await request(app).get('/api/properties').set('Cookie', tenantCookie);
  assert.equal(tenantProperties.status, 200);
  assert.equal(tenantProperties.body.some(property => property.id === saved.body.property.id), false);
  const adminProperties = await request(app).get('/api/properties').set('Cookie', adminCookie);
  assert.equal(adminProperties.status, 200);
  assert.equal(adminProperties.body.some(property => property.id === saved.body.property.id), true);
  assert.equal((await request(app).get('/api/properties').set('Cookie', advocateCookie)).status, 403);
});

test('real HTTP approved manager creates paise-only draft and the linked tenant confirms it', async () => {
  const landlord = db.createUser({
    uid: `landlord-tenancy-${randomBytes(8).toString('hex')}`,
    displayName: 'Approved Property Owner',
    email: `owner-${randomBytes(8).toString('hex')}@example.test`,
    passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')),
    role: 'landlord',
    agentStatus: 'approved'
  });
  const tenant = db.createUser({
    uid: `tenant-tenancy-${randomBytes(8).toString('hex')}`,
    displayName: 'Tenant API Test',
    email: `tenant-${randomBytes(8).toString('hex')}@example.test`,
    passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')),
    role: 'tenant'
  });
  const property = db.createProperty({
    id: `property-tenancy-${randomBytes(8).toString('hex')}`,
    ownerId: landlord.uid,
    name: 'Paise Storage Property',
    city: 'Jaipur',
    monthlyRentPaise: 3500000,
    securityDepositPaise: 7000000
  });
  const managerCookie = `nyaayos_session=${auth.signSession(landlord)}`;
  const postAsManager = body => request(app).post('/api/tenancies')
    .set('Cookie', managerCookie)
    .set('Origin', 'https://nyaayos.test')
    .set('X-Requested-With', 'XMLHttpRequest')
    .send(body);
  const base = {
    propertyId: property.id,
    tenantEmail: tenant.email,
    monthlyRentPaise: 3500000,
    securityDepositPaise: 7000000,
    maintenanceChargesPaise: 12500
  };
  const tenantCreateAttempt = await request(app).post('/api/tenancies')
    .set('Cookie', `nyaayos_session=${auth.signSession(tenant)}`)
    .set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest').send(base);
  assert.equal(tenantCreateAttempt.status, 403);
  const pendingManager = db.createUser({ uid: `manager-pending-${randomBytes(8).toString('hex')}`, displayName: 'Pending Manager', email: `pending-manager-${randomBytes(8).toString('hex')}@example.test`, passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')), role: 'landlord', agentStatus: 'pending' });
  const pendingManagerResponse = await request(app).post('/api/tenancies').set('Cookie', `nyaayos_session=${auth.signSession(pendingManager)}`).set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest').send(base);
  assert.equal(pendingManagerResponse.status, 403);
  const foreignProperty = db.createProperty({ id: `foreign-property-${randomBytes(8).toString('hex')}`, ownerId: tenant.uid, name: 'Other Account Property', city: 'Jaipur', monthlyRentPaise: 1000000, securityDepositPaise: 1000000 });
  const foreignPropertyResponse = await postAsManager({ ...base, propertyId: foreignProperty.id });
  assert.equal(foreignPropertyResponse.status, 404);
  const legacyRupeeRequest = await postAsManager({ ...base, monthlyRent: 35000 });
  assert.equal(legacyRupeeRequest.status, 400);

  const saved = await postAsManager(base);
  assert.equal(saved.status, 201);
  assert.equal(saved.body.invitation.delivery, 'in_app');
  assert.equal(saved.body.invitation.emailSent, false);
  assert.equal(saved.body.tenancy.landlordId, landlord.uid);
  assert.equal(saved.body.tenancy.tenantId, tenant.uid);
  assert.equal(saved.body.tenancy.status, 'awaiting_tenant');
  assert.equal(saved.body.tenancy.monthlyRentPaise, 3500000);
  assert.equal(saved.body.tenancy.securityDepositPaise, 7000000);
  assert.equal(saved.body.tenancy.maintenanceChargesPaise, 12500);
  assert.equal(saved.body.tenancy.monthlyRent, undefined);
  assert.equal(saved.body.tenancy.securityDeposit, undefined);
  const persisted = db.getTenancyById(saved.body.tenancy.id);
  assert.equal(persisted.monthlyRentPaise, 3500000);
  assert.equal(persisted.securityDepositPaise, 7000000);
  assert.equal(persisted.monthlyRent, undefined, 'legacy rupee columns are removed from persisted tenancy records');
  assert.equal(db.getProperties(landlord.uid).find(item => item.id === property.id).status, 'Awaiting tenant confirmation');

  const accepted = await request(app).post(`/api/tenancies/${encodeURIComponent(saved.body.tenancy.id)}/accept`)
    .set('Cookie', `nyaayos_session=${auth.signSession(tenant)}`)
    .set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest').send({});
  assert.equal(accepted.status, 200);
  assert.equal(accepted.body.tenancy.status, 'pending_review');
  assert.equal(db.getProperties(landlord.uid).find(item => item.id === property.id).status, 'Occupied');
  const otherTenant = db.createUser({ uid: `other-${randomBytes(8).toString('hex')}`, displayName: 'Other Tenant', email: `other-${randomBytes(8).toString('hex')}@example.test`, passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')), role: 'tenant' });
  const unauthorizedAccept = await request(app).post(`/api/tenancies/${encodeURIComponent(saved.body.tenancy.id)}/accept`)
    .set('Cookie', `nyaayos_session=${auth.signSession(otherTenant)}`)
    .set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest').send({});
  assert.equal(unauthorizedAccept.status, 404);
});

test('real HTTP condition-report and deposit actions persist and require both parties', async () => {
  const tenant = db.getUserById('demo-tenant-arjun');
  const landlord = db.getUserById('demo-landlord-mehta');
  const tenantCookie = `nyaayos_session=${auth.signSession(tenant)}`;
  const landlordCookie = `nyaayos_session=${auth.signSession(landlord)}`;
  const csrf = agent => agent.set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest');

  const initial = await request(app).get('/api/condition-reports').query({ tenancyId: 'tenancy-demo-402' }).set('Cookie', tenantCookie);
  assert.equal(initial.status, 200);
  assert.equal(initial.body.demo, undefined);

  const created = await csrf(request(app).post('/api/condition-reports').set('Cookie', tenantCookie))
    .send({ tenancyId: 'tenancy-demo-402', reportType: 'move_out' });
  assert.equal(created.status, 201);
  const reportId = created.body.report.id;
  const uploaded = await csrf(request(app).post('/api/documents').set('Cookie', tenantCookie))
    .send({ tenancyId: 'tenancy-demo-402', name: 'Condition evidence', mimeType: 'application/pdf', accessScope: 'mutual', fileBase64: Buffer.from('%PDF-1.4\ncondition').toString('base64'), consentAccepted: true });
  assert.equal(uploaded.status, 200);
  const noShareConsent = await csrf(request(app).post(`/api/condition-reports/${reportId}/evidence`).set('Cookie', tenantCookie))
    .send({ documentId: uploaded.body.document.documentId });
  assert.equal(noShareConsent.status, 400);
  const evidence = await csrf(request(app).post(`/api/condition-reports/${reportId}/evidence`).set('Cookie', tenantCookie))
    .send({ documentId: uploaded.body.document.documentId, consentAccepted: true });
  assert.equal(evidence.status, 201);
  assert.equal(db.getConsentRecords(tenant.uid).some(item => item.purpose === `condition-evidence:${reportId}`), true);
  const item = await csrf(request(app).post(`/api/condition-reports/${reportId}/items`).set('Cookie', tenantCookie))
    .send({ room: 'Kitchen', notes: 'Meter photo reviewed', meterReadings: { water: '118' }, inventory: ['Ceiling fan'] });
  assert.equal(item.status, 201);

  const tenantConfirm = await csrf(request(app).post(`/api/condition-reports/${reportId}/confirm`).set('Cookie', tenantCookie)).send({ confirmed: true });
  assert.equal(tenantConfirm.status, 200);
  assert.equal(tenantConfirm.body.locked, false);
  const landlordConfirm = await csrf(request(app).post(`/api/condition-reports/${reportId}/confirm`).set('Cookie', landlordCookie)).send({ confirmed: true });
  assert.equal(landlordConfirm.status, 200);
  assert.equal(landlordConfirm.body.locked, true);

  const clock = await csrf(request(app).post('/api/deposit-clock').set('Cookie', tenantCookie))
    .send({ tenancyId: 'tenancy-demo-402', moveOutDate: '2027-01-31' });
  assert.equal(clock.status, 201);
  assert.equal(clock.body.clock.dueDate, '2027-02-28');
  assert.equal(Number.isSafeInteger(clock.body.depositAmountPaise), true);
  const proposed = await csrf(request(app).post(`/api/deposit-clock/${clock.body.clock.id}/deductions`).set('Cookie', landlordCookie))
    .send({ description: 'Documented repair', amountPaise: 12500 });
  assert.equal(proposed.status, 201);
  const responseToDeduction = await csrf(request(app).post(`/api/deposit-clock/${clock.body.clock.id}/deductions/${proposed.body.deduction.id}/respond`).set('Cookie', tenantCookie))
    .send({ decision: 'dispute' });
  assert.equal(responseToDeduction.status, 200);
  assert.equal(responseToDeduction.body.deduction.status, 'disputed');
});

test('real HTTP tenancy records, evidence, and deposit actions stay isolated from another tenant', async () => {
  const createTenant = suffix => db.createUser({
    uid: `isolation-${suffix}-${randomBytes(8).toString('hex')}`,
    displayName: `Isolation ${suffix}`,
    email: `isolation-${suffix}-${randomBytes(8).toString('hex')}@example.test`,
    passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')),
    role: 'tenant'
  });
  const owner = db.createUser({
    uid: `isolation-owner-${randomBytes(8).toString('hex')}`,
    displayName: 'Isolation Owner',
    email: `isolation-owner-${randomBytes(8).toString('hex')}@example.test`,
    passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')),
    role: 'landlord',
    agentStatus: 'approved'
  });
  const otherLandlord = db.createUser({ uid: `isolation-other-landlord-${randomBytes(8).toString('hex')}`, displayName: 'Other Manager', email: `other-manager-${randomBytes(8).toString('hex')}@example.test`, passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')), role: 'landlord', agentStatus: 'approved' });
  const tenantA = createTenant('tenant-a');
  const tenantB = createTenant('tenant-b');
  const tenancyId = `isolation-tenancy-${randomBytes(8).toString('hex')}`;
  db.createTenancy({
    id: tenancyId,
    tenancyId,
    landlordId: owner.uid,
    tenantId: tenantA.uid,
    propertyName: 'Isolation Test Property',
    propertyAddress: 'Private address',
    city: 'Jaipur',
    monthlyRentPaise: 2500000,
    securityDepositPaise: 2500000,
    status: 'active'
  });
  const reportId = `isolation-report-${randomBytes(8).toString('hex')}`;
  db.createConditionReport({ id: reportId, tenancyId, reportType: 'move_in', createdBy: tenantA.uid, createdAt: new Date().toISOString() });
  const clockId = `isolation-clock-${randomBytes(8).toString('hex')}`;
  db.createDepositClock({ id: clockId, tenancyId, createdBy: tenantA.uid, moveOutDate: '2027-01-01', dueDate: '2027-02-01', createdAt: new Date().toISOString() });
  const deductionId = `isolation-deduction-${randomBytes(8).toString('hex')}`;
  db.addDepositDeduction({ id: deductionId, clockId, createdBy: owner.uid, description: 'Test proposal', amountPaise: 10000, createdAt: new Date().toISOString() });
  const notificationId = `isolation-notification-${randomBytes(8).toString('hex')}`;
  db.createNotification({ id: notificationId, tenancyId, userId: tenantA.uid, senderId: owner.uid, title: 'Private tenancy notification', message: 'Private message', type: 'test', createdAt: new Date().toISOString() });
  const documentId = `isolation-document-${randomBytes(8).toString('hex')}`;
  db.createDocument({
    id: documentId,
    documentId,
    tenancyId,
    name: 'Private evidence',
    category: 'Evidence',
    accessScope: 'mutual',
    uploadedBy: tenantA.uid,
    uploaderUid: tenantA.uid,
    uploadedByRole: 'tenant',
    uploaderRole: 'tenant',
    fileSize: '0.0 MB',
    fileSizeBytes: 0,
    mimeType: 'application/pdf',
    verified: 0,
    serverPromoted: 1,
    binaryVerified: 1,
    sha256Hash: 'fixture-hash',
    storagePath: null,
    createdAt: new Date().toISOString()
  });

  const cookieA = `nyaayos_session=${auth.signSession(tenantA)}`;
  const cookieB = `nyaayos_session=${auth.signSession(tenantB)}`;
  const otherLandlordCookie = `nyaayos_session=${auth.signSession(otherLandlord)}`;
  const ownerCookie = `nyaayos_session=${auth.signSession(owner)}`;
  const post = (url, cookie, body) => request(app).post(url)
    .set('Cookie', cookie)
    .set('Origin', 'https://nyaayos.test')
    .set('X-Requested-With', 'XMLHttpRequest')
    .send(body);

  const visibleTenancies = await request(app).get('/api/tenancies').set('Cookie', cookieA);
  assert.ok(visibleTenancies.body.some(item => item.id === tenancyId));
  const hiddenTenancies = await request(app).get('/api/tenancies').set('Cookie', cookieB);
  assert.equal(hiddenTenancies.body.some(item => item.id === tenancyId), false);
  const otherManagerTenancies = await request(app).get('/api/tenancies').set('Cookie', otherLandlordCookie);
  assert.equal(otherManagerTenancies.body.some(item => item.id === tenancyId), false);
  const tenantANotifications = await request(app).get('/api/notifications').set('Cookie', cookieA);
  assert.ok(tenantANotifications.body.some(item => item.id === notificationId));
  const tenantBNotifications = await request(app).get('/api/notifications').set('Cookie', cookieB);
  assert.equal(tenantBNotifications.body.some(item => item.id === notificationId), false);
  const managerNotifications = await request(app).get('/api/notifications').set('Cookie', otherLandlordCookie);
  assert.equal(managerNotifications.body.some(item => item.id === notificationId), false);

  for (const url of [
    `/api/documents?tenancyId=${encodeURIComponent(tenancyId)}`,
    `/api/rentRecords?tenancyId=${encodeURIComponent(tenancyId)}`,
    `/api/condition-reports?tenancyId=${encodeURIComponent(tenancyId)}`,
    `/api/condition-reports/compare?tenancyId=${encodeURIComponent(tenancyId)}`,
    `/api/deposit-clock?tenancyId=${encodeURIComponent(tenancyId)}`
  ]) {
    const response = await request(app).get(url).set('Cookie', cookieB);
    assert.equal(response.status, 404, `Tenant B must not read Tenant A data from ${url.split('?')[0]}`);
    const managerResponse = await request(app).get(url).set('Cookie', otherLandlordCookie);
    assert.equal(managerResponse.status, 404, `another landlord must not read this tenancy from ${url.split('?')[0]}`);
  }

  const deniedRequests = [
    post('/api/rentRecords', cookieB, { tenancyId, month: 'March 2027', amountPaise: 2500000, consentAccepted: true }),
    post('/api/condition-reports', cookieB, { tenancyId, reportType: 'move_out' }),
    post(`/api/condition-reports/${reportId}/items`, cookieB, { room: 'Kitchen', notes: 'Unauthorized', meterReadings: {}, inventory: [] }),
    post(`/api/condition-reports/${reportId}/evidence`, cookieB, { documentId, consentAccepted: true }),
    post(`/api/condition-reports/${reportId}/confirm`, cookieB, { confirmed: true }),
    post('/api/deposit-clock', cookieB, { tenancyId, moveOutDate: '2027-01-01' }),
    post(`/api/deposit-clock/${clockId}/deductions`, cookieB, { description: 'Unauthorized', amountPaise: 10000 }),
    post(`/api/deposit-clock/${clockId}/deductions/${deductionId}/respond`, cookieB, { decision: 'accept' }),
    post('/api/getSecureDocumentDownloadUrl', cookieB, { documentId }),
    post('/api/updateDocumentScope', cookieB, { documentId, newScope: 'private', updaterUid: tenantA.uid }),
    post('/api/deleteDocument', cookieB, { documentId, callerUid: tenantA.uid })
  ];
  for (const denied of deniedRequests) {
    const response = await denied;
    assert.ok([403, 404].includes(response.status), `Tenant B mutation must be denied, got ${response.status}`);
  }
  assert.ok(db.getTenancyById(tenancyId));
  assert.ok(db.getDocumentById(documentId), 'denied caller-supplied IDs must not delete another tenant document');
  assert.ok(db.getDepositDeductionById(deductionId), 'denied caller must not alter another tenancy deduction');

  const allowedRead = await request(app).get(`/api/documents?tenancyId=${encodeURIComponent(tenancyId)}`).set('Cookie', cookieA);
  assert.equal(allowedRead.status, 200);
  assert.ok(allowedRead.body.some(item => item.documentId === documentId));
  for (const url of [
    `/api/rentRecords?tenancyId=${encodeURIComponent(tenancyId)}`,
    `/api/condition-reports?tenancyId=${encodeURIComponent(tenancyId)}`,
    `/api/condition-reports/compare?tenancyId=${encodeURIComponent(tenancyId)}`,
    `/api/deposit-clock?tenancyId=${encodeURIComponent(tenancyId)}`
  ]) {
    const response = await request(app).get(url).set('Cookie', cookieA);
    assert.equal(response.status, 200, `Tenant A should retain access to their own records from ${url.split('?')[0]}`);
  }
  const ownerReadable = await request(app).get(`/api/deposit-clock?tenancyId=${encodeURIComponent(tenancyId)}`).set('Cookie', ownerCookie);
  assert.equal(ownerReadable.status, 200);
});

test('real HTTP advocate review reveals assigned details and never marks enforceability', async () => {
  const advocate = db.getUserById('demo-advocate-rajeshwar');
  const advocateCookie = `nyaayos_session=${auth.signSession(advocate)}`;
  const originalTenancy = db.getTenancyById('tenancy-demo-402');

  const queue = await request(app).get('/api/advocateQueue').set('Cookie', advocateCookie);
  assert.equal(queue.status, 200);
  const assignedCase = queue.body.find(item => item.tenancyId === 'tenancy-demo-402');
  assert.ok(assignedCase);
  assert.equal(assignedCase.tenancy.propertyAddress, originalTenancy.propertyAddress);

  const tenantDenied = await request(app).get('/api/advocateQueue').set('Cookie', `nyaayos_session=${auth.signSession(db.getUserById('demo-tenant-arjun'))}`);
  assert.equal(tenantDenied.status, 403);

  const review = await request(app).post('/api/advocateQueue/review').set('Cookie', advocateCookie)
    .set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest')
    .send({ caseId: assignedCase.id, decision: 'reviewed', advocateNotes: 'Reviewed the submitted tenancy terms.' });
  assert.equal(review.status, 200);
  assert.equal(review.body.status, 'review_recorded');
  assert.doesNotMatch(review.body.message, /enforceable/i);
  const updatedTenancy = db.getTenancyById('tenancy-demo-402');
  assert.equal(updatedTenancy.status, originalTenancy.status);
  assert.equal(updatedTenancy.agreementStatus, originalTenancy.agreementStatus);
});

test('real HTTP tenancy list requires advocate verification and masks unassigned records', async () => {
  const verifiedAdvocate = db.getUserById('demo-advocate-rajeshwar');
  const verifiedCookie = `nyaayos_session=${auth.signSession(verifiedAdvocate)}`;
  const unverifiedAdvocate = db.createUser({
    uid: `unverified-advocate-${randomBytes(8).toString('hex')}`,
    displayName: 'Unverified Advocate',
    email: `unverified-advocate-${randomBytes(8).toString('hex')}@example.test`,
    passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')),
    role: 'advocate',
    verifiedAdvocate: false
  });
  const unassignedId = `unassigned-advocate-${randomBytes(8).toString('hex')}`;
  db.createTenancy({
    id: unassignedId,
    tenancyId: unassignedId,
    landlordId: `private-landlord-${randomBytes(8).toString('hex')}`,
    tenantId: `private-tenant-${randomBytes(8).toString('hex')}`,
    assignedAdvocateId: null,
    propertyName: 'Private property name',
    propertyAddress: 'Private street 123',
    city: 'Jaipur',
    tenantName: 'Private tenant name',
    tenantEmail: 'private-tenant@example.test',
    tenantPhone: '9999999999',
    landlordName: 'Private landlord name',
    landlordEmail: 'private-landlord@example.test',
    securityDepositPaise: 4000000,
    monthlyRentPaise: 2000000,
    status: 'awaiting_review'
  });

  const deniedList = await request(app).get('/api/tenancies').set('Cookie', `nyaayos_session=${auth.signSession(unverifiedAdvocate)}`);
  assert.equal(deniedList.status, 403);
  const deniedQueue = await request(app).get('/api/advocateQueue').set('Cookie', `nyaayos_session=${auth.signSession(unverifiedAdvocate)}`);
  assert.equal(deniedQueue.status, 403);

  const list = await request(app).get('/api/tenancies').set('Cookie', verifiedCookie);
  assert.equal(list.status, 200);
  const unassigned = list.body.find(item => item.id === unassignedId);
  assert.ok(unassigned);
  assert.deepEqual(Object.keys(unassigned).sort(), ['city', 'id', 'status', 'tenancyId', 'type']);
  for (const privateField of ['propertyAddress', 'propertyName', 'tenantEmail', 'tenantPhone', 'tenantName', 'landlordEmail', 'landlordName', 'securityDepositPaise', 'monthlyRentPaise']) {
    assert.equal(Object.hasOwn(unassigned, privateField), false, `unassigned advocate metadata must omit ${privateField}`);
  }
  const assigned = list.body.find(item => item.id === 'tenancy-demo-402');
  assert.equal(assigned.propertyAddress, db.getTenancyById('tenancy-demo-402').propertyAddress);
  assert.equal(typeof assigned.tenantEmail, 'string');
});

test('real HTTP document downloads enforce private, mutual, and assigned-advocate scopes', async () => {
  const tenant = db.createUser({ uid: `scope-tenant-${randomBytes(8).toString('hex')}`, displayName: 'Scope Tenant', email: `scope-tenant-${randomBytes(8).toString('hex')}@example.test`, passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')), role: 'tenant' });
  const landlord = db.createUser({ uid: `scope-landlord-${randomBytes(8).toString('hex')}`, displayName: 'Scope Landlord', email: `scope-landlord-${randomBytes(8).toString('hex')}@example.test`, passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')), role: 'landlord', agentStatus: 'approved' });
  const advocate = db.getUserById('demo-advocate-rajeshwar');
  const unverifiedAdvocate = db.createUser({ uid: `scope-unverified-${randomBytes(8).toString('hex')}`, displayName: 'Unverified Scope Advocate', email: `scope-unverified-${randomBytes(8).toString('hex')}@example.test`, passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')), role: 'advocate', verifiedAdvocate: false });
  const tenancyId = `scope-tenancy-${randomBytes(8).toString('hex')}`;
  db.createTenancy({ id: tenancyId, tenancyId, landlordId: landlord.uid, tenantId: tenant.uid, assignedAdvocateId: advocate.uid, propertyName: 'Document scope case', city: 'Jaipur', monthlyRentPaise: 2500000, securityDepositPaise: 2500000, status: 'active' });
  const reportId = `scope-report-${randomBytes(8).toString('hex')}`;
  db.createConditionReport({ id: reportId, tenancyId, reportType: 'move_in', createdBy: tenant.uid, createdAt: new Date().toISOString() });
  const clockId = `scope-clock-${randomBytes(8).toString('hex')}`;
  db.createDepositClock({ id: clockId, tenancyId, createdBy: tenant.uid, moveOutDate: '2027-01-01', dueDate: '2027-02-01', createdAt: new Date().toISOString() });

  const makeDocument = (scope, uploader) => {
    const documentId = `scope-document-${randomBytes(8).toString('hex')}`;
    const storagePath = `${documentId}.pdf`;
    writeFileSync(path.join(process.env.STORAGE_DIR, storagePath), Buffer.from('%PDF-1.4\nscope test\n%%EOF'));
    db.createDocument({ id: documentId, documentId, tenancyId, name: `${scope} evidence`, category: 'Evidence', accessScope: scope, uploadedBy: uploader.uid, uploaderUid: uploader.uid, uploadedByRole: uploader.role, uploaderRole: uploader.role, fileSize: '0.0 MB', fileSizeBytes: 0, mimeType: 'application/pdf', verified: 0, serverPromoted: 1, binaryVerified: 1, sha256Hash: randomBytes(32).toString('hex'), storagePath, createdAt: new Date().toISOString() });
    return documentId;
  };
  const tenantPrivate = makeDocument('private', tenant);
  const landlordPrivate = makeDocument('private', landlord);
  const mutual = makeDocument('mutual', tenant);
  const advocateReview = makeDocument('advocate_review', landlord);
  const cookie = user => `nyaayos_session=${auth.signSession(user)}`;
  const post = (url, user, body) => request(app).post(url).set('Cookie', cookie(user)).set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest').send(body);
  const stream = (documentId, user) => request(app).get('/api/streamDocument').query({ documentId }).set('Cookie', cookie(user));

  for (const user of [tenant, landlord]) {
    const docs = await request(app).get('/api/documents').query({ tenancyId }).set('Cookie', cookie(user));
    assert.equal(docs.status, 200);
    assert.ok(docs.body.some(item => item.documentId === mutual));
  }
  const tenantDocs = await request(app).get('/api/documents').query({ tenancyId }).set('Cookie', cookie(tenant));
  assert.ok(tenantDocs.body.some(item => item.documentId === tenantPrivate));
  assert.equal(tenantDocs.body.some(item => item.documentId === landlordPrivate), false);
  assert.equal(tenantDocs.body.some(item => item.documentId === advocateReview), false);
  const advocateDocs = await request(app).get('/api/documents').query({ tenancyId }).set('Cookie', cookie(advocate));
  assert.equal(advocateDocs.status, 200);
  assert.deepEqual(advocateDocs.body.map(item => item.documentId), [advocateReview]);
  assert.equal((await request(app).get('/api/documents').query({ tenancyId }).set('Cookie', cookie(unverifiedAdvocate))).status, 404);
  assert.equal((await request(app).get('/api/condition-reports').query({ tenancyId }).set('Cookie', cookie(unverifiedAdvocate))).status, 404);

  assert.equal((await stream(tenantPrivate, tenant)).status, 200);
  assert.equal((await stream(mutual, tenant)).status, 200);
  assert.equal((await stream(mutual, landlord)).status, 200);
  assert.equal((await stream(landlordPrivate, tenant)).status, 404);
  assert.equal((await stream(advocateReview, tenant)).status, 404);
  assert.equal((await stream(tenantPrivate, advocate)).status, 404);
  assert.equal((await stream(mutual, advocate)).status, 404);
  assert.equal((await stream(advocateReview, advocate)).status, 200);
  assert.equal((await post('/api/getSecureDocumentDownloadUrl', tenant, { documentId: tenantPrivate })).status, 200);
  assert.equal((await post('/api/getSecureDocumentDownloadUrl', tenant, { documentId: landlordPrivate })).status, 404);
  assert.equal((await post('/api/getSecureDocumentDownloadUrl', tenant, { documentId: advocateReview })).status, 404);

  const unrelated = db.createUser({ uid: `scope-unrelated-${randomBytes(8).toString('hex')}`, displayName: 'Unrelated', email: `scope-unrelated-${randomBytes(8).toString('hex')}@example.test`, passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')), role: 'tenant' });
  assert.equal((await stream(mutual, unrelated)).status, 404);
  assert.equal((await post('/api/getSecureDocumentDownloadUrl', advocate, { documentId: mutual })).status, 404);
  assert.equal((await post('/api/getSecureDocumentDownloadUrl', advocate, { documentId: advocateReview })).status, 200);
  assert.equal((await stream(advocateReview, unverifiedAdvocate)).status, 404);
  assert.equal((await post(`/api/condition-reports/${reportId}/items`, advocate, { room: 'Kitchen', notes: 'No', meterReadings: {}, inventory: [] })).status, 404);
  assert.equal((await post('/api/condition-reports', advocate, { tenancyId, reportType: 'move_out' })).status, 404);
  assert.equal((await post(`/api/condition-reports/${reportId}/evidence`, advocate, { documentId: mutual, consentAccepted: true })).status, 404);
  assert.equal((await post(`/api/condition-reports/${reportId}/confirm`, advocate, { confirmed: true })).status, 404);
  assert.equal((await post('/api/documents', advocate, { tenancyId, name: 'Advocate upload', mimeType: 'application/pdf', fileBase64: Buffer.from('%PDF-1.4\nadvocate').toString('base64'), consentAccepted: true })).status, 404);
  assert.equal((await request(app).get('/api/deposit-clock').query({ tenancyId }).set('Cookie', cookie(advocate))).status, 404);
  assert.equal((await post('/api/deposit-clock', advocate, { tenancyId, moveOutDate: '2027-02-03' })).status, 404);
  assert.equal(db.getConditionReportById(reportId).tenantConfirmedAt, null);
  assert.equal(db.getDepositClockById(clockId).status, 'open');
});

test('real HTTP rent records require sharing consent and notify the other party as self-reported', async () => {
  const tenant = db.getUserById('demo-tenant-arjun');
  const landlord = db.getUserById('demo-landlord-mehta');
  const tenantCookie = `nyaayos_session=${auth.signSession(tenant)}`;
  const payload = { tenancyId: 'tenancy-demo-402', month: 'February 2027', amountPaise: 1850000, paymentDate: '2027-02-01', paymentMethod: 'UPI', transactionRef: 'reference-test' };
  const noConsent = await request(app).post('/api/rentRecords').set('Cookie', tenantCookie)
    .set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest').send(payload);
  assert.equal(noConsent.status, 400);

  const saved = await request(app).post('/api/rentRecords').set('Cookie', tenantCookie)
    .set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest').send({ ...payload, consentAccepted: true });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.record.status, 'recorded_by_tenant');
  assert.equal(saved.body.record.amountPaise, 1850000);
  assert.equal(saved.body.record.amount, undefined);
  assert.equal(saved.body.record.receiptHash, '');
  assert.equal(db.getConsentRecords(tenant.uid).some(item => item.purpose === 'rent-record:tenancy-demo-402'), true);
  assert.equal(db.getNotifications(landlord.uid).some(item => item.type === 'rent_record' && /does not verify payment/i.test(item.message)), true);
});

test('real HTTP privacy controls list and withdraw consent, export data, and delete the account', async () => {
  const agent = request.agent(app);
  const email = `privacy-${randomBytes(10).toString('hex')}@example.test`;
  const password = `Nyaayos-${randomBytes(18).toString('base64url')}`;
  const origin = 'https://nyaayos.test';
  const register = await agent.post('/api/auth/register').set('Origin', origin).set('X-Requested-With', 'XMLHttpRequest')
    .send({ name: 'Privacy Test', email, password, consentAccepted: true });
  assert.equal(register.status, 201);
  assert.ok(register.body.profile.uid);

  const consents = await agent.get('/api/me/consents');
  assert.equal(consents.status, 200);
  assert.ok(consents.body.some(item => item.purpose === 'account'));
  const withdrawn = await agent.post('/api/me/consents/withdraw').set('Origin', origin).set('X-Requested-With', 'XMLHttpRequest').send({ purpose: 'account' });
  assert.equal(withdrawn.status, 200);
  assert.equal(withdrawn.body.withdrawn, true);
  assert.ok(db.getConsentRecords(register.body.profile.uid).find(item => item.purpose === 'account').withdrawnAt);

  const exported = await agent.get('/api/me/export');
  assert.equal(exported.status, 200);
  assert.equal(exported.body.profile.uid, register.body.profile.uid);
  assert.equal(exported.headers['cache-control'], 'private, no-store');

  const deleted = await agent.post('/api/me/delete').set('Origin', origin).set('X-Requested-With', 'XMLHttpRequest')
    .send({ password, confirmation: 'DELETE' });
  assert.equal(deleted.status, 200);
  assert.equal(deleted.body.anonymized, true);
  assert.equal((await agent.get('/api/me/consents')).status, 401);
});

test('account export omits internal document storage and uploader identifiers', async () => {
  const tenant = db.getUserById('demo-tenant-arjun');
  const exported = await request(app).get('/api/me/export').set('Cookie', `nyaayos_session=${auth.signSession(tenant)}`);
  assert.equal(exported.status, 200);
  assert.ok(exported.body.documentMetadata.length > 0);
  for (const document of exported.body.documentMetadata) {
    assert.equal(Object.hasOwn(document, 'storagePath'), false);
    assert.equal(Object.hasOwn(document, 'uploaderUid'), false);
    assert.equal(Object.hasOwn(document, 'uploadedBy'), false);
    assert.equal(Object.hasOwn(document, 'uploaderRole'), false);
  }
});

test('admin manager approval API is role-gated, audited, and revokes old sessions', async () => {
  const admin = db.getUserById('admin-registrar-rj');
  const applicant = db.createUser({ uid: `manager-request-${randomBytes(8).toString('hex')}`, displayName: 'Manager Applicant', email: `manager-applicant-${randomBytes(8).toString('hex')}@example.test`, passwordHash: auth.hashPassword(randomBytes(24).toString('base64url')), role: 'tenant', agentStatus: 'pending' });
  const adminCookie = `nyaayos_session=${auth.signSession(admin)}`;
  const oldApplicantCookie = `nyaayos_session=${auth.signSession(applicant)}`;
  const anonymous = await request(app).get('/api/admin/manager-requests');
  assert.equal(anonymous.status, 401);

  const requests = await request(app).get('/api/admin/manager-requests').set('Cookie', adminCookie);
  assert.equal(requests.status, 200);
  assert.ok(requests.body.some(item => item.uid === applicant.uid));
  assert.equal(Object.hasOwn(requests.body.find(item => item.uid === applicant.uid), 'passwordHash'), false);

  const decision = await request(app).post(`/api/admin/manager-requests/${encodeURIComponent(applicant.uid)}/decision`)
    .set('Cookie', adminCookie).set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest').send({ decision: 'approve' });
  assert.equal(decision.status, 200);
  assert.equal(decision.body.user.role, 'landlord');
  assert.equal(decision.body.user.agentStatus, 'approved');
  assert.equal(decision.body.reauthenticationRequired, true);
  assert.equal((await request(app).get('/api/me/consents').set('Cookie', oldApplicantCookie)).status, 401);

  const adminUsers = await request(app).get('/api/admin/users').set('Cookie', adminCookie);
  assert.equal(adminUsers.status, 200);
  assert.equal(Object.hasOwn(adminUsers.body.find(item => item.uid === applicant.uid), 'passwordHash'), false);
  const audit = await request(app).get('/api/admin/audit').set('Cookie', adminCookie);
  assert.equal(audit.status, 200);
  assert.equal(audit.body.integrity.validHashes, true);
  assert.ok(audit.body.events.some(item => item.action === 'MANAGER_ROLE_APPROVED' && item.targetId === applicant.uid));

  const auditDb = new DatabaseSync(path.join(testDataDir, 'nyaayos.sqlite3'));
  const latest = auditDb.prepare('SELECT id, action FROM audit_logs ORDER BY rowid DESC LIMIT 1').get();
  try {
    auditDb.prepare('UPDATE audit_logs SET action = ? WHERE id = ?').run('TAMPERED_ACTION', latest.id);
    const tampered = await request(app).get('/api/admin/audit').set('Cookie', adminCookie);
    assert.equal(tampered.body.integrity.validHashes, false);
    assert.equal(tampered.body.integrity.firstInvalidId, latest.id);
  } finally {
    auditDb.prepare('UPDATE audit_logs SET action = ? WHERE id = ?').run(latest.action, latest.id);
    auditDb.close();
  }
  assert.equal((await request(app).get('/api/admin/audit').set('Cookie', adminCookie)).body.integrity.validHashes, true);
});

test('real HTTP admin endpoints deny tenant, landlord, and advocate roles', async () => {
  const roleCookies = [
    ['tenant', `nyaayos_session=${auth.signSession(db.getUserById('demo-tenant-arjun'))}`],
    ['landlord', `nyaayos_session=${auth.signSession(db.getUserById('demo-landlord-mehta'))}`],
    ['advocate', `nyaayos_session=${auth.signSession(db.getUserById('demo-advocate-rajeshwar'))}`]
  ];
  const adminReads = ['/api/admin/users', '/api/admin/manager-requests', '/api/admin/audit'];
  for (const [role, cookie] of roleCookies) {
    for (const url of adminReads) {
      const response = await request(app).get(url).set('Cookie', cookie);
      assert.equal(response.status, 403, `${role} must not access ${url}`);
    }
    const decision = await request(app).post('/api/admin/manager-requests/nonexistent-applicant/decision')
      .set('Cookie', cookie).set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest').send({ decision: 'approve' });
    assert.equal(decision.status, 403, `${role} must not decide manager requests`);

    for (const [url, body] of [
      ['/api/recordAuditEvent', { action: 'FORGED' }],
      ['/api/dispatchNotification', { userId: 'demo-tenant-arjun', message: 'forged' }]
    ]) {
      const response = await request(app).post(url).set('Cookie', cookie)
        .set('Origin', 'https://nyaayos.test').set('X-Requested-With', 'XMLHttpRequest').send(body);
      assert.equal(response.status, 403, `${role} must not write trusted-process data through ${url}`);
    }
  }
  assert.equal(db.getUserById('nonexistent-applicant'), null);
});
