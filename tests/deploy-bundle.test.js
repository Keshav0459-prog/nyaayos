import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function writeFixture(root, relativePath, content = 'fixture') {
  const file = path.join(root, relativePath);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

function listFiles(root, relative = '') {
  const directory = path.join(root, relative);
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const child = path.posix.join(relative.replaceAll(path.sep, '/'), entry.name);
    return entry.isDirectory() ? listFiles(root, child) : [child];
  }).sort();
}

test('deployment bundle contains only the allowlisted runtime, templates, and built assets', () => {
  const sandbox = mkdtempSync(path.join(os.tmpdir(), 'nyaayos-deploy-bundle-'));
  const source = path.join(sandbox, 'source');
  const output = path.join(sandbox, 'bundle');
  const builder = fileURLToPath(new URL('../scripts/create-deploy-bundle.cjs', import.meta.url));
  const allowed = [
    'dist/index.html', 'dist/assets/app.js',
    'package.json', 'package-lock.json',
    'server/server.js', 'server/db.js', 'server/auth.js', 'server/package.json',
    'deploy/nyaayos-api.service', 'deploy/nyaayos-backup.service', 'deploy/nyaayos-backup.timer',
    'deploy/nginx-nyaayos.conf', 'deploy/README.md'
  ].sort();
  const sourceFiles = allowed.filter(file => file !== 'deploy/nginx-nyaayos.conf').concat('server/nginx-nyaayos.conf');
  const excluded = [
    '.env', '.env.local', 'oracle_key.pem', '.secrets', 'server/.env', 'server/storage/private.pdf',
    'server/nyaayos.sqlite3', 'tests/example.test.js', 'docs/internal.md', '.git/config',
    'node_modules/express/index.js', 'scripts/create-deploy-bundle.cjs'
  ];

  try {
    for (const file of sourceFiles) writeFixture(source, file);
    for (const file of excluded) writeFixture(source, file, 'not copied');

    const created = spawnSync(process.execPath, [builder, '--root', source, '--out', output], { encoding: 'utf8' });
    assert.equal(created.status, 0, created.stderr || created.stdout);
    assert.deepEqual(listFiles(output), allowed);

    const refusal = spawnSync(process.execPath, [builder, '--root', source, '--out', output], { encoding: 'utf8' });
    assert.equal(refusal.status, 1);
    assert.match(refusal.stderr, /already exists/);
    assert.deepEqual(listFiles(output), allowed, 'an existing output bundle must not be removed or modified');
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
});
