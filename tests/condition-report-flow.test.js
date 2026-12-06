import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import request from 'supertest';

const dataDir = mkdtempSync(path.join(tmpdir(), 'nyaayos-stage4-flow-'));
const storageDir = mkdtempSync(path.join(tmpdir(), 'nyaayos-stage4-storage-'));

process.env.NODE_ENV = 'test';
process.env.DATA_DIR = dataDir;
process.env.STORAGE_DIR = storageDir;
process.env.SESSION_SECRET = randomBytes(48).toString('base64url');
process.env.APP_ORIGIN = 'https://nyaayos.test';

const require = createRequire(import.meta.url);
const app = require('../server/server.js');
const db = require('../server/db.js');
const auth = require('../server/auth.js');

test.after(() => {
  try {
    rmSync(dataDir, { recursive: true, force: true });
    rmSync(storageDir, { recursive: true, force: true });
  } catch { /* Windows SQLite handle may remain open until process exit */ }
});

test('Stage 4 vertical flow: tenant creates & confirms condition report, landlord views & locks it', async () => {
  const origin = 'https://nyaayos.test';
  const tenantPassword = `Tenant-${randomBytes(12).toString('hex')}`;
  const landlordPassword = `Landlord-${randomBytes(12).toString('hex')}`;

  const landlord = db.createUser({
    uid: `stage4-landlord-${randomBytes(6).toString('hex')}`,
    displayName: 'Stage 4 Landlord',
    email: `s4-landlord-${randomBytes(6).toString('hex')}@example.test`,
    passwordHash: auth.hashPassword(landlordPassword),
    role: 'landlord',
    agentStatus: 'approved'
  });

  const tenant = db.createUser({
    uid: `stage4-tenant-${randomBytes(6).toString('hex')}`,
    displayName: 'Stage 4 Tenant',
    email: `s4-tenant-${randomBytes(6).toString('hex')}@example.test`,
    passwordHash: auth.hashPassword(tenantPassword),
    role: 'tenant',
    agentStatus: 'none'
  });

  const tenancy = db.createTenancy({
    id: `stage4-tenancy-${randomBytes(6).toString('hex')}`,
    tenancyId: `stage4-tenancy-${randomBytes(6).toString('hex')}`,
    landlordId: landlord.uid,
    tenantId: tenant.uid,
    propertyName: 'Flat 101, Bapu Nagar',
    city: 'Jaipur',
    monthlyRentPaise: 2000000,
    securityDepositPaise: 2000000,
    status: 'active'
  });

  // 1. Tenant logs in via real /api/auth/login
  const tenantAgent = request.agent(app);
  const tenantLogin = await tenantAgent
    .post('/api/auth/login')
    .set('Origin', origin)
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({ email: tenant.email, password: tenantPassword });
  assert.equal(tenantLogin.status, 200);
  assert.equal(tenantLogin.body.profile.uid, tenant.uid);

  // 2. Tenant loads tenancies
  const tenanciesRes = await tenantAgent.get('/api/tenancies');
  assert.equal(tenanciesRes.status, 200);
  assert.equal(tenanciesRes.body.some(t => t.id === tenancy.id), true);

  // 3. Tenant creates condition report
  const createReport = await tenantAgent
    .post('/api/condition-reports')
    .set('Origin', origin)
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({ tenancyId: tenancy.id, reportType: 'move_in' });
  assert.equal(createReport.status, 201);
  const reportId = createReport.body.report.id;

  // 4. Tenant adds room inspection item
  const addItem = await tenantAgent
    .post(`/api/condition-reports/${encodeURIComponent(reportId)}/items`)
    .set('Origin', origin)
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({
      room: 'Living Room',
      notes: 'Walls freshly painted; ceiling fan working.',
      meterReadings: { electricity: '4120 kWh' },
      inventory: ['Ceiling fan', 'Curtain rod']
    });
  assert.equal(addItem.status, 201);

  // 5. Tenant submits authenticated in-app confirmation
  const tenantConfirm = await tenantAgent
    .post(`/api/condition-reports/${encodeURIComponent(reportId)}/confirm`)
    .set('Origin', origin)
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({ confirmed: true });
  assert.equal(tenantConfirm.status, 200);
  assert.ok(tenantConfirm.body.report.tenantConfirmedAt);
  assert.notEqual(tenantConfirm.body.report.status, 'locked');

  // 6. Reload check (GET /api/condition-reports) persists items & confirmation
  const reloadRes = await tenantAgent.get(`/api/condition-reports?tenancyId=${encodeURIComponent(tenancy.id)}`);
  assert.equal(reloadRes.status, 200);
  const reloaded = reloadRes.body.reports.find(r => r.id === reportId);
  assert.equal(reloaded.items.length, 1);
  assert.equal(reloaded.items[0].room, 'Living Room');
  assert.ok(reloaded.tenantConfirmedAt);

  // 7. Landlord logs in, views saved report, and records counterparty confirmation (locks report)
  const landlordAgent = request.agent(app);
  const landlordLogin = await landlordAgent
    .post('/api/auth/login')
    .set('Origin', origin)
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({ email: landlord.email, password: landlordPassword });
  assert.equal(landlordLogin.status, 200);

  const landlordView = await landlordAgent.get(`/api/condition-reports?tenancyId=${encodeURIComponent(tenancy.id)}`);
  assert.equal(landlordView.status, 200);
  assert.equal(landlordView.body.reports[0].items[0].room, 'Living Room');

  const landlordConfirm = await landlordAgent
    .post(`/api/condition-reports/${encodeURIComponent(reportId)}/confirm`)
    .set('Origin', origin)
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({ confirmed: true });
  assert.equal(landlordConfirm.status, 200);
  assert.ok(landlordConfirm.body.report.landlordConfirmedAt);
  assert.equal(landlordConfirm.body.report.status, 'locked');
});
