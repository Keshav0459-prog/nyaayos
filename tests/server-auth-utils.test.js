import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

process.env.SESSION_SECRET = crypto.randomBytes(48).toString('base64url');
const require = createRequire(import.meta.url);
const auth = require('../server/auth.js');

test('password hashes use scrypt and reject incorrect passwords', () => {
  const encoded = auth.hashPassword('a-long-demo-password');
  assert.match(encoded, /^scrypt\$16384\$8\$1\$/);
  assert.equal(auth.verifyPassword('a-long-demo-password', encoded), true);
  assert.equal(auth.verifyPassword('incorrect-password', encoded), false);
  assert.equal(auth.verifyPassword('anything', 'pilot_pass_hash'), false);
});

test('signed sessions are tamper-evident, expire, and contain no user profile data', () => {
  const user = { uid: 'user-123', role: 'tenant', email: 'private@example.test' };
  const token = auth.signSession(user);
  const claims = auth.verifySession(token);
  assert.equal(claims.sub, user.uid);
  assert.equal(claims.role, 'tenant');
  assert.equal('email' in claims, false);
  const [header, payload, signature] = token.split('.');
  const tamperedSignature = `${signature[0] === 'A' ? 'B' : 'A'}${signature.slice(1)}`;
  assert.equal(auth.verifySession(`${header}.${payload}.${tamperedSignature}`), null);
  const expiredPayload = Buffer.from(JSON.stringify({ sub: user.uid, exp: 1 })).toString('base64url');
  const expiredContent = `${header}.${expiredPayload}`;
  const expiredSignature = crypto.createHmac('sha256', process.env.SESSION_SECRET).update(expiredContent).digest('base64url');
  assert.equal(auth.verifySession(`${expiredContent}.${expiredSignature}`), null);
});

