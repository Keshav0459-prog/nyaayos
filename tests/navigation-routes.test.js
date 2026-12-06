import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PUBLIC_SCREENS,
  VALID_SCREENS,
  normalizeScreenId,
  resolveRoute
} from '../src/lib/navigationRouter.js';

test('normalizeScreenId strips hashes and maps legacy aliases to canonical routes', () => {
  assert.equal(normalizeScreenId(''), 'screen-1-homepage');
  assert.equal(normalizeScreenId('#screen-2-signin'), 'screen-2-signin');
  assert.equal(normalizeScreenId('screen-17-legal-mediation'), 'screen-20-legal-mediation');
  assert.equal(normalizeScreenId('#screen-19-condition-report'), 'screen-17-condition-report');
});

test('DepositClockScreen uses valid canonical route IDs instead of broken screen IDs', () => {
  const src = readFileSync(new URL('../src/screens/DepositClockScreen.jsx', import.meta.url), 'utf8');
  assert.equal(src.includes('screen-17-legal-mediation'), false);
  assert.equal(src.includes('screen-19-condition-report'), false);
  assert.equal(src.includes('screen-20-legal-mediation'), true);
  assert.equal(src.includes('screen-17-condition-report'), true);
});

test('unknown routes resolve to a safe not-found screen instead of blanking', () => {
  const result = resolveRoute('#screen-999-does-not-exist', { sessionUser: null, isDemoMode: false });
  assert.equal(result.screen, 'screen-404-not-found');
  assert.equal(result.isUnknown, true);
});

test('unauthenticated users can access public screens and are redirected to sign-in for protected screens', () => {
  for (const pub of PUBLIC_SCREENS) {
    const res = resolveRoute(pub, { sessionUser: null, isDemoMode: false });
    assert.equal(res.screen, pub);
    assert.equal(res.isUnauthorized, false);
  }

  const protectedRes = resolveRoute('screen-4-tenant-dashboard', { sessionUser: null, isDemoMode: false });
  assert.equal(protectedRes.screen, 'screen-2-signin');
  assert.equal(protectedRes.isUnauthorized, true);
  assert.equal(protectedRes.redirectReason, 'auth_required');
});

test('direct URL refresh and Back/Forward transitions enforce auth and role guards consistently', () => {
  const tenant = { uid: 'u1', role: 'tenant', agentStatus: 'none' };
  const admin = { uid: 'u2', role: 'admin', agentStatus: 'none' };
  const landlord = { uid: 'u3', role: 'landlord', agentStatus: 'approved' };
  const advocate = { uid: 'u4', role: 'advocate', verifiedAdvocate: true };

  // Direct nested hash refresh while signed in
  assert.equal(resolveRoute('#screen-18-deposit-clock', { sessionUser: tenant }).screen, 'screen-18-deposit-clock');
  // Direct nested hash refresh while signed out
  assert.equal(resolveRoute('#screen-18-deposit-clock', { sessionUser: null }).screen, 'screen-2-signin');

  // Simulated Back/Forward sequence: Home -> Sign In -> Back to Home -> Forward to Sign In
  const historyStack = ['screen-1-homepage', 'screen-2-signin'];
  const backTarget = resolveRoute(historyStack[0], { sessionUser: null });
  const forwardTarget = resolveRoute(historyStack[1], { sessionUser: null });
  assert.equal(backTarget.screen, 'screen-1-homepage');
  assert.equal(forwardTarget.screen, 'screen-2-signin');

  // Role-restricted screens on button or popstate navigation
  assert.equal(resolveRoute('screen-15-admin', { sessionUser: tenant }).screen, 'screen-403-unauthorized');
  assert.equal(resolveRoute('screen-5-landlord-dashboard', { sessionUser: tenant }).screen, 'screen-403-unauthorized');
  assert.equal(resolveRoute('screen-11-advocate-workspace', { sessionUser: tenant }).screen, 'screen-403-unauthorized');

  assert.equal(resolveRoute('screen-15-admin', { sessionUser: admin }).screen, 'screen-15-admin');
  assert.equal(resolveRoute('screen-5-landlord-dashboard', { sessionUser: landlord }).screen, 'screen-5-landlord-dashboard');
  assert.equal(resolveRoute('screen-11-advocate-workspace', { sessionUser: advocate }).screen, 'screen-11-advocate-workspace');

  // Every valid screen resolves cleanly without undefined/blank
  for (const id of VALID_SCREENS) {
    const r = resolveRoute(id, { sessionUser: tenant });
    assert.ok(r.screen === id || r.screen === 'screen-403-unauthorized');
  }
});
