const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const fixturePassword = crypto.randomBytes(24).toString('base64url');
const incorrectPassword = crypto.randomBytes(24).toString('base64url');
const dataDir = process.env.NYAAYOS_TEST_DATA_DIR;
if (!dataDir) throw new Error('Test data directory is required.');
process.env.SESSION_SECRET = crypto.randomBytes(48).toString('base64url');
process.env.DATA_DIR = dataDir;
process.env.STORAGE_DIR = path.join(dataDir, 'storage');
process.env.SEED_DEMO = '1';
const app = require('../server/server.js');
assert.equal(app.get('trust proxy'), 1);

function response() {
  return {
    statusCode: 200,
    headers: {},
    status(code) { this.statusCode = code; return this; },
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    json(body) { this.body = body; return this; }
  };
}

function route(pathname, method) {
  const layer = app._router.stack.find(item => item.route && item.route.path === pathname && item.route.methods[method]);
  assert.ok(layer, `route ${method} ${pathname} is registered`);
  return layer.route.stack.at(-1).handle;
}

function request(body = {}, user = null) {
  return { body, user, path: '/test', ip: '127.0.0.1', headers: {}, get(name) { return this.headers[name.toLowerCase()]; } };
}

  const badRoleResponse = response();
  route('/api/auth/register', 'post')(request({ name: 'Test', email: 'bad@example.test', password: fixturePassword, role: 'admin', consentAccepted: true }), badRoleResponse);
  assert.equal(badRoleResponse.statusCode, 400);

  const registerResponse = response();
  const hadNodeEnv = Object.hasOwn(process.env, 'NODE_ENV');
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  const closedRegistration = response();
  route('/api/auth/register', 'post')(request({ name: 'Closed', email: 'closed@example.test', password: fixturePassword, consentAccepted: true }), closedRegistration);
  assert.equal(closedRegistration.statusCode, 503);
  if (hadNodeEnv) process.env.NODE_ENV = previousNodeEnv;
  else delete process.env.NODE_ENV;
  route('/api/auth/register', 'post')(request({ name: 'Example Tenant', email: 'tenant@example.test', password: fixturePassword, role: 'landlord', consentAccepted: true }), registerResponse);
  assert.equal(registerResponse.statusCode, 201);
  assert.equal(registerResponse.body.profile.role, 'tenant');
  assert.equal(registerResponse.body.profile.agentStatus, 'pending');
  assert.equal(registerResponse.body.token, undefined);
  const consentResponse = response();
  route('/api/me/consents', 'get')(request({}, { uid: registerResponse.body.profile.uid, role: 'tenant' }), consentResponse);
  assert.equal(consentResponse.body.length, 1);
  const cookieHeader = registerResponse.headers['set-cookie'];
  assert.match(cookieHeader, /HttpOnly/);
  assert.match(cookieHeader, /SameSite=Strict/);
  const cookie = cookieHeader.split(';')[0];

  const sessionRequest = request();
  sessionRequest.headers.cookie = cookie;
  const sessionResponse = response();
  const meRoute = app._router.stack.find(item => item.route?.path === '/api/auth/me');
  meRoute.route.stack[0].handle(sessionRequest, sessionResponse, () => meRoute.route.stack[1].handle(sessionRequest, sessionResponse));
  assert.equal(sessionResponse.statusCode, 200);
  assert.equal(sessionResponse.body.profile.uid, registerResponse.body.profile.uid);

  const anonymousResponse = response();
  meRoute.route.stack[0].handle(request(), anonymousResponse, () => assert.fail('anonymous request passed authentication'));
  assert.equal(anonymousResponse.statusCode, 401);

  const wrongUserResponse = response();
  route('/api/rentRecords', 'post')(request({ tenancyId: 'tenancy-demo-402', amountPaise: 1850000, consentAccepted: true }, { uid: registerResponse.body.profile.uid, role: 'tenant' }), wrongUserResponse);
  assert.equal(wrongUserResponse.statusCode, 403);
  const validRentResponse = response();
  route('/api/rentRecords', 'post')(request({ tenancyId: 'tenancy-demo-402', amountPaise: 1850000, month: 'January 2025', paymentDate: '2025-01-01', paymentMethod: 'UPI', consentAccepted: true }, { uid: 'demo-tenant-arjun', role: 'tenant' }), validRentResponse);
  assert.equal(validRentResponse.statusCode, 200);
  assert.equal(validRentResponse.body.record.amountPaise, 1850000);
  assert.equal(validRentResponse.body.record.amount, undefined);

  const listResponse = response();
  route('/api/tenancies', 'get')(request({}, { uid: registerResponse.body.profile.uid, role: 'tenant' }), listResponse);
  assert.deepEqual(listResponse.body, []);
  const db = require('../server/db');
  db.createTenancy({ id: 'test-unassigned-tenancy', city: 'Jaipur', status: 'awaiting_review', propertyAddress: 'private address', tenantEmail: 'private@example.test', assignedAdvocateId: null });
  const advocateList = response();
  route('/api/tenancies', 'get')(request({}, { uid: 'demo-advocate-rajeshwar', role: 'advocate', verifiedAdvocate: true }), advocateList);
  const unassigned = advocateList.body.find(item => item.id === 'test-unassigned-tenancy');
  assert.deepEqual(Object.keys(unassigned).sort(), ['city', 'id', 'status', 'tenancyId', 'type']);
  assert.equal(unassigned.type, 'tenancy');
  const assigned = advocateList.body.find(item => item.id === 'tenancy-demo-402');
  assert.equal(assigned.propertyAddress.startsWith('Flat 402'), true);

  const upload = route('/api/documents', 'post');
  const uploadBody = { tenancyId: 'tenancy-demo-402', name: 'Test evidence', mimeType: 'application/pdf', accessScope: 'mutual', fileBase64: Buffer.from('%PDF-1.4\nexample').toString('base64'), consentAccepted: true };
  const invalidFileResponse = response();
  upload(request({ ...uploadBody, mimeType: 'image/png' }, { uid: 'demo-tenant-arjun', role: 'tenant' }), invalidFileResponse);
  assert.equal(invalidFileResponse.statusCode, 400);
  const noConsentResponse = response();
  upload(request({ ...uploadBody, consentAccepted: false }, { uid: 'demo-tenant-arjun', role: 'tenant' }), noConsentResponse);
  assert.equal(noConsentResponse.statusCode, 400);
  const traversalResponse = response();
  upload(request({ ...uploadBody, storagePath: '../outside' }, { uid: 'demo-tenant-arjun', role: 'tenant' }), traversalResponse);
  assert.equal(traversalResponse.statusCode, 400);
  const wrongPartyResponse = response();
  upload(request(uploadBody, { uid: registerResponse.body.profile.uid, role: 'tenant' }), wrongPartyResponse);
  assert.equal(wrongPartyResponse.statusCode, 404);
  const oversizedBase64 = Buffer.alloc(10 * 1024 * 1024 + 1).toString('base64');
  const oversizedResponse = response();
  upload(request({ ...uploadBody, fileBase64: oversizedBase64 }, { uid: 'demo-tenant-arjun', role: 'tenant' }), oversizedResponse);
  assert.equal(oversizedResponse.statusCode, 400);
  const validUploadResponse = response();
  upload(request(uploadBody, { uid: 'demo-tenant-arjun', role: 'tenant' }), validUploadResponse);
  assert.equal(validUploadResponse.statusCode, 200);
  assert.match(validUploadResponse.body.document.sha256Hash, /^[a-f0-9]{64}$/);
  assert.equal(validUploadResponse.body.document.binaryVerified, 1);
  const downloadLinkResponse = response();
  route('/api/getSecureDocumentDownloadUrl', 'post')(request({ documentId: validUploadResponse.body.document.documentId }, { uid: 'demo-tenant-arjun', role: 'tenant' }), downloadLinkResponse);
  assert.equal(downloadLinkResponse.body.success, true);
  assert.equal(downloadLinkResponse.body.expiresAt, undefined);
  const jpegWithExif = Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x06, 0x47, 0x50, 0x53, 0x21, 0xff, 0xda, 0x00, 0x02, 0xff, 0xd9]);
  const jpegResponse = response();
  upload(request({ ...uploadBody, name: 'JPEG evidence', mimeType: 'image/jpeg', fileBase64: jpegWithExif.toString('base64') }, { uid: 'demo-tenant-arjun', role: 'tenant' }), jpegResponse);
  assert.equal(jpegResponse.statusCode, 200);
  const storedJpeg = fs.readFileSync(path.join(dataDir, 'storage', jpegResponse.body.document.storagePath));
  assert.deepEqual(storedJpeg.subarray(0, 2), Buffer.from([0xff, 0xd8]));
  assert.equal(storedJpeg.includes(Buffer.from('GPS!')), false);

  const reportResponse = response();
  route('/api/condition-reports', 'post')(request({ tenancyId: 'tenancy-demo-402', reportType: 'move_in' }, { uid: 'demo-tenant-arjun', role: 'tenant' }), reportResponse);
  if (reportResponse.statusCode !== 201) process.stderr.write(String(reportResponse.body?.error || 'report rejected'));
  assert.equal(reportResponse.statusCode, 201);
  const reportId = reportResponse.body.report.id;
  const evidenceRequest = request({ documentId: validUploadResponse.body.document.documentId }, { uid: 'demo-tenant-arjun', role: 'tenant' });
  evidenceRequest.params = { reportId };
  const missingShareConsent = response();
  route('/api/condition-reports/:reportId/evidence', 'post')(evidenceRequest, missingShareConsent);
  assert.equal(missingShareConsent.statusCode, 400);
  const sharedEvidence = response();
  const shareRequest = request({ documentId: validUploadResponse.body.document.documentId, consentAccepted: true }, { uid: 'demo-tenant-arjun', role: 'tenant' });
  shareRequest.params = { reportId };
  route('/api/condition-reports/:reportId/evidence', 'post')(shareRequest, sharedEvidence);
  assert.equal(sharedEvidence.statusCode, 201);
  const reportListRequest = request({}, { uid: 'demo-tenant-arjun', role: 'tenant' });
  reportListRequest.query = { tenancyId: 'tenancy-demo-402' };
  const reportListResponse = response();
  route('/api/condition-reports', 'get')(reportListRequest, reportListResponse);
  assert.equal(reportListResponse.body.demo, undefined);
  assert.equal(reportListResponse.body.reports.some(item => item.id === reportId), true);
  const itemRequest = request({ room: 'Kitchen', notes: 'Demo condition', meterReadings: { water: '10' }, inventory: ['One fan'] }, { uid: 'demo-tenant-arjun', role: 'tenant' });
  itemRequest.params = { reportId };
  const itemResponse = response();
  route('/api/condition-reports/:reportId/items', 'post')(itemRequest, itemResponse);
  assert.equal(itemResponse.statusCode, 201);

  const confirmRoute = route('/api/condition-reports/:reportId/confirm', 'post');
  const tenantConfirmRequest = request({ confirmed: true }, { uid: 'demo-tenant-arjun', role: 'tenant' });
  tenantConfirmRequest.params = { reportId };
  const tenantConfirmResponse = response();
  confirmRoute(tenantConfirmRequest, tenantConfirmResponse);
  assert.equal(tenantConfirmResponse.body.locked, false);
  const landlordConfirmRequest = request({ confirmed: true }, { uid: 'demo-landlord-mehta', role: 'landlord' });
  landlordConfirmRequest.params = { reportId };
  const landlordConfirmResponse = response();
  confirmRoute(landlordConfirmRequest, landlordConfirmResponse);
  assert.equal(landlordConfirmResponse.body.locked, true);

  const clockResponse = response();
  route('/api/deposit-clock', 'post')(request({ tenancyId: 'tenancy-demo-402', moveOutDate: '2026-11-01' }, { uid: 'demo-tenant-arjun', role: 'tenant' }), clockResponse);
  assert.equal(clockResponse.statusCode, 201);
  assert.equal(Number.isSafeInteger(clockResponse.body.depositAmountPaise), true);
  const deductionRequest = request({ description: 'Demo repair estimate', amountPaise: 250000 }, { uid: 'demo-landlord-mehta', role: 'landlord' });
  deductionRequest.params = { clockId: clockResponse.body.clock.id };
  const deductionResponse = response();
  route('/api/deposit-clock/:clockId/deductions', 'post')(deductionRequest, deductionResponse);
  assert.equal(deductionResponse.statusCode, 201);
  const deductionRespondRequest = request({ decision: 'dispute' }, { uid: 'demo-tenant-arjun', role: 'tenant' });
  deductionRespondRequest.params = { clockId: clockResponse.body.clock.id, deductionId: deductionResponse.body.deduction.id };
  const deductionRespondResponse = response();
  route('/api/deposit-clock/:clockId/deductions/:deductionId/respond', 'post')(deductionRespondRequest, deductionRespondResponse);
  assert.equal(deductionRespondResponse.body.deduction.status, 'disputed');

const originMiddleware = app.verifyRequestOrigin;
const foreignRequest = request();
foreignRequest.method = 'POST';
foreignRequest.protocol = 'https';
foreignRequest.get = name => ({ host: 'nyaayos.example', origin: 'https://attacker.invalid', 'x-requested-with': 'XMLHttpRequest' })[name.toLowerCase()];
const foreignResponse = response();
originMiddleware(foreignRequest, foreignResponse, () => assert.fail('foreign origin passed CSRF checks'));
assert.equal(foreignResponse.statusCode, 403);
const sameOriginRequest = request();
sameOriginRequest.method = 'POST';
sameOriginRequest.protocol = 'http';
sameOriginRequest.get = name => ({ host: 'localhost:3000', origin: 'http://localhost:3000', 'x-requested-with': 'XMLHttpRequest' })[name.toLowerCase()];
const sameOriginResponse = response();
let sameOriginPassed = false;
originMiddleware(sameOriginRequest, sameOriginResponse, () => { sameOriginPassed = true; });
assert.equal(sameOriginPassed, true);

const loginHandler = route('/api/auth/login', 'post');
for (let attempt = 0; attempt < 5; attempt += 1) {
  const failedLogin = response();
  loginHandler(request({ email: 'locked@example.test', password: incorrectPassword }), failedLogin);
  assert.equal(failedLogin.statusCode, 401);
}
const lockedLogin = response();
  loginHandler(request({ email: 'locked@example.test', password: incorrectPassword }), lockedLogin);
assert.equal(lockedLogin.statusCode, 429);

const logoutRequest = request();
logoutRequest.headers.cookie = cookie;
const logoutResponse = response();
route('/api/auth/logout', 'post')(logoutRequest, logoutResponse);
assert.equal(logoutResponse.body.success, true);
const revokedResponse = response();
meRoute.route.stack[0].handle(sessionRequest, revokedResponse, () => assert.fail('revoked session passed authentication'));
assert.equal(revokedResponse.statusCode, 401);

  const exportResponse = response();
  const withdrawResponse = response();
  route('/api/me/consents/withdraw', 'post')(request({ purpose: 'account' }, { uid: registerResponse.body.profile.uid, role: 'tenant' }), withdrawResponse);
  assert.equal(withdrawResponse.body.withdrawn, true);
  route('/api/me/export', 'get')(request({}, { uid: registerResponse.body.profile.uid, role: 'tenant' }), exportResponse);
  assert.equal(exportResponse.body.profile.uid, registerResponse.body.profile.uid);
  assert.ok(Array.isArray(exportResponse.body.consents));
  const deletionReportId = 'test-deletion-report';
  db.createConditionReport({ id: deletionReportId, tenancyId: 'tenancy-demo-402', reportType: 'move_in', createdBy: registerResponse.body.profile.uid, createdAt: new Date().toISOString() });
  db.createDocument({ id: 'test-retained-evidence', documentId: 'test-retained-evidence', tenancyId: 'tenancy-demo-402', name: 'evidence', uploadedBy: registerResponse.body.profile.uid, uploaderUid: registerResponse.body.profile.uid, uploadedByRole: 'tenant', uploaderRole: 'tenant', storagePath: null });
  db.addConditionEvidence({ id: 'test-evidence-reference', reportId: deletionReportId, documentId: 'test-retained-evidence', fileHash: 'test-hash', serverTimestamp: new Date().toISOString(), createdBy: registerResponse.body.profile.uid });
  const deleteResponse = response();
  route('/api/me/delete', 'post')(request({ password: fixturePassword, confirmation: 'DELETE' }, { uid: registerResponse.body.profile.uid, role: 'tenant' }), deleteResponse);
  assert.equal(deleteResponse.body.success, true);
  const retainedEvidenceDocument = db.getDocumentById('test-retained-evidence');
  assert.equal(retainedEvidenceDocument.uploadedBy, 'anonymized');
  assert.equal(deleteResponse.body.retainedEvidenceDocumentCount, 1);
  assert.equal(db.getConditionEvidence(deletionReportId).find(item => item.id === 'test-evidence-reference').createdBy, 'anonymized');
  assert.equal(db.getConditionReportById(deletionReportId).createdBy, 'anonymized');
  assert.equal(db.getUserById(registerResponse.body.profile.uid).displayName, 'Deleted account');
