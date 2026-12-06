import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('production SQLite initialization does not seed demo accounts', () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'nyaayos-prod-empty-'));
  try {
    const result = spawnSync(process.execPath, ['-e', "const db=require('./server/db.js'); const count=db.getUsers().length; db.recordAuditLog({action:'TEST_CHAIN'}); process.stdout.write(String(count));"], {
      cwd: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), encoding: 'utf8', timeout: 15000,
      env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dataDir, SESSION_SECRET: 'x'.repeat(48), COOKIE_SECURE: '1', APP_ORIGIN: 'https://nyaayos.example' }
    });
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.equal(result.stdout.trim().split('\n').at(-1), '0');
    const verifier = spawnSync(process.execPath, ['scripts/verify-audit-chain.cjs'], {
      cwd: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), encoding: 'utf8', timeout: 15000,
      env: { ...process.env, DATA_DIR: dataDir }
    });
    assert.equal(verifier.status, 0, verifier.stderr || verifier.stdout);
    assert.match(verifier.stdout, /Verified 1 audit entries/);
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test('production startup refuses development seed data', () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'nyaayos-prod-seed-'));
  try {
    const result = spawnSync(process.execPath, ['-e', "require('./server/db.js')"], {
      cwd: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), encoding: 'utf8', timeout: 15000,
      env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dataDir, SEED_DEMO: '1' }
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /SEED_DEMO is forbidden/);
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test('API rejects role escalation, requires sessions, and scopes tenancy data', () => {
  const harness = fileURLToPath(new URL('./api-harness.cjs', import.meta.url));
  const dataDir = mkdtempSync(path.join(tmpdir(), 'nyaayos-api-test-'));
  try {
    const result = spawnSync(process.execPath, [harness], {
      encoding: 'utf8', timeout: 15000,
      env: { ...process.env, NYAAYOS_TEST_DATA_DIR: dataDir }
    });
    assert.equal(result.status, 0, result.stderr || result.stdout);
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});
