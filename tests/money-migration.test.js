import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('SQLite migration backfills paise columns from existing rupee rows', () => {
  const dataDir = mkdtempSync(path.join(os.tmpdir(), 'nyaayos-money-migration-'));
  try {
    const harness = fileURLToPath(new URL('./money-migration-harness.cjs', import.meta.url));
    const result = spawnSync(process.execPath, [harness], {
      encoding: 'utf8',
      timeout: 15000,
      env: { ...process.env, NYAAYOS_MIGRATION_DATA_DIR: dataDir }
    });
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /monthly rent 1254321, deposit 45987, maintenance 2345, property rent 2222222/);
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});
