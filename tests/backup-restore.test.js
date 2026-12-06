import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

const require = createRequire(import.meta.url);
const { createEncryptedBackup, restoreEncryptedBackup } = require('../scripts/backup-bundle.cjs');

test('[Node helper] encrypted backup and isolated restore preserve SQLite rows, evidence files, and SHA-256 hashes', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'nyaayos-bak-ok-'));
  try {
    const dataDir = path.join(root, 'data');
    const storageDir = path.join(root, 'storage');
    const backupDir = path.join(root, 'backups');
    const restoreDataDir = path.join(root, 'restore-data');
    const restoreStorageDir = path.join(root, 'restore-storage');
    mkdirSync(dataDir, { recursive: true });
    mkdirSync(storageDir, { recursive: true });

    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(path.join(dataDir, 'nyaayos.sqlite3'));
    const evidenceBytes = Buffer.from('fictional-condition-photo-bytes-123');
    const evidenceHash = crypto.createHash('sha256').update(evidenceBytes).digest('hex');
    const relFile = 'tenancy-fictional-1/living-room.jpg';
    mkdirSync(path.join(storageDir, 'tenancy-fictional-1'), { recursive: true });
    writeFileSync(path.join(storageDir, relFile), evidenceBytes);

    db.exec(`
      CREATE TABLE documents (id TEXT PRIMARY KEY, storagePath TEXT, fileHash TEXT);
      CREATE TABLE condition_evidence (id TEXT PRIMARY KEY, documentId TEXT, fileHash TEXT);
    `);
    db.prepare('INSERT INTO documents (id, storagePath, fileHash) VALUES (?, ?, ?)').run('doc-1', relFile, evidenceHash);
    db.prepare('INSERT INTO condition_evidence (id, documentId, fileHash) VALUES (?, ?, ?)').run('ev-1', 'doc-1', evidenceHash);
    db.close();

    const key = `test-backup-key-${crypto.randomBytes(12).toString('hex')}`;
    const archiveFile = path.join(backupDir, 'nyaayos-test.enc');
    const bak = createEncryptedBackup({ dataDir, storageDir, outputFile: archiveFile, encryptionKey: key });

    assert.equal(bak.evidenceCount, 1);
    assert.ok(existsSync(bak.checksumFile));
    assert.equal(JSON.stringify(bak).includes(key), false, 'encryption key must never appear in backup metadata');

    const restored = restoreEncryptedBackup({
      archiveFile,
      encryptionKey: key,
      restoreDataDir,
      restoreStorageDir
    });
    assert.equal(restored.restoredFileCount, 1);
    assert.equal(restored.verifiedRowCount, 1);
    assert.deepEqual(readFileSync(path.join(restoreStorageDir, relFile)), evidenceBytes);

    const restoredDb = new DatabaseSync(restored.restoredDbPath, { readOnly: true });
    const row = restoredDb.prepare('SELECT id, storagePath, fileHash FROM documents WHERE id = ?').get('doc-1');
    restoredDb.close();
    assert.equal(row.fileHash, evidenceHash);
  } finally {
    try { rmSync(root, { recursive: true, force: true }); } catch { /* ignore Windows handle delay */ }
  }
});

test('[Node helper] restore rejects missing evidence files referenced by SQLite', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'nyaayos-bak-missing-'));
  try {
    const dataDir = path.join(root, 'data');
    const storageDir = path.join(root, 'storage');
    mkdirSync(dataDir, { recursive: true });
    mkdirSync(storageDir, { recursive: true });

    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(path.join(dataDir, 'nyaayos.sqlite3'));
    db.exec('CREATE TABLE documents (id TEXT PRIMARY KEY, storagePath TEXT, fileHash TEXT);');
    db.prepare('INSERT INTO documents (id, storagePath, fileHash) VALUES (?, ?, ?)').run('doc-missing', 'missing-photo.jpg', 'deadbeef');
    db.close();

    const key = `test-backup-key-${crypto.randomBytes(12).toString('hex')}`;
    const archiveFile = path.join(root, 'backups', 'missing.enc');
    createEncryptedBackup({ dataDir, storageDir, outputFile: archiveFile, encryptionKey: key });

    assert.throws(() => restoreEncryptedBackup({
      archiveFile,
      encryptionKey: key,
      restoreDataDir: path.join(root, 'restore-data'),
      restoreStorageDir: path.join(root, 'restore-storage')
    }), /missing evidence file/i);
  } finally {
    try { rmSync(root, { recursive: true, force: true }); } catch { /* ignore Windows handle delay */ }
  }
});

test('[Node helper] restore rejects corrupted archive, mismatched checksum, wrong key, and non-empty target dirs', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'nyaayos-bak-corrupt-'));
  try {
    const dataDir = path.join(root, 'data');
    const storageDir = path.join(root, 'storage');
    mkdirSync(dataDir, { recursive: true });
    mkdirSync(storageDir, { recursive: true });

    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(path.join(dataDir, 'nyaayos.sqlite3'));
    db.exec('CREATE TABLE documents (id TEXT PRIMARY KEY, storagePath TEXT, fileHash TEXT);');
    db.close();

    const key = `test-backup-key-${crypto.randomBytes(12).toString('hex')}`;
    const archiveFile = path.join(root, 'backups', 'valid.enc');
    createEncryptedBackup({ dataDir, storageDir, outputFile: archiveFile, encryptionKey: key });

    // 1. Wrong key fails authentication tag
    assert.throws(() => restoreEncryptedBackup({
      archiveFile,
      encryptionKey: 'wrong-key-0000000000',
      restoreDataDir: path.join(root, 'r1-data'),
      restoreStorageDir: path.join(root, 'r1-storage')
    }));

    // 2. Non-empty target dir refused
    const existingData = path.join(root, 'existing-data');
    mkdirSync(existingData, { recursive: true });
    writeFileSync(path.join(existingData, 'nyaayos.sqlite3'), 'live-db');
    assert.throws(() => restoreEncryptedBackup({
      archiveFile,
      encryptionKey: key,
      restoreDataDir: existingData,
      restoreStorageDir: path.join(root, 'r2-storage')
    }), /Refusing to overwrite/i);

    // 3. Corrupted checksum / archive
    writeFileSync(`${archiveFile}.sha256`, '0000000000000000  valid.enc\n');
    assert.throws(() => restoreEncryptedBackup({
      archiveFile,
      encryptionKey: key,
      restoreDataDir: path.join(root, 'r3-data'),
      restoreStorageDir: path.join(root, 'r3-storage')
    }), /checksum mismatch/i);
  } finally {
    try { rmSync(root, { recursive: true, force: true }); } catch { /* ignore Windows handle delay */ }
  }
});
