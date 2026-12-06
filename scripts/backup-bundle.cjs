'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { DatabaseSync } = require('node:sqlite');

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function collectFiles(rootDir, baseDir = rootDir) {
  if (!fs.existsSync(rootDir)) return [];
  const entries = fs.readdirSync(rootDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  const out = [];
  for (const entry of entries) {
    const full = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full, baseDir));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, full).replace(/\\/g, '/');
      out.push({ relPath: rel, fullPath: full });
    }
  }
  return out;
}

function deriveKey(passphraseOrKey, salt) {
  if (Buffer.isBuffer(passphraseOrKey) && passphraseOrKey.length === 32) return passphraseOrKey;
  if (typeof passphraseOrKey !== 'string' || passphraseOrKey.length < 16) {
    throw new Error('Backup encryption key must be at least 16 characters.');
  }
  return crypto.scryptSync(passphraseOrKey, salt, 32);
}

/**
 * Create a consistent SQLite snapshot + STORAGE_DIR evidence bundle,
 * compute SHA-256 manifest, compress, and encrypt with AES-256-GCM.
 */
function createEncryptedBackup({ dataDir, storageDir, outputFile, encryptionKey }) {
  if (!dataDir || !storageDir || !outputFile) {
    throw new Error('dataDir, storageDir, and outputFile are required.');
  }
  const dbPath = path.join(dataDir, 'nyaayos.sqlite3');
  if (!fs.existsSync(dbPath)) throw new Error('Source SQLite database not found.');
  if (!fs.existsSync(storageDir)) throw new Error('Source STORAGE_DIR does not exist.');

  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(path.dirname(outputFile), '.tmp-backup-'));
  try {
    const snapshotPath = path.join(tmpDir, 'nyaayos.sqlite3');
    const sourceDb = new DatabaseSync(dbPath, { readOnly: true });
    try {
      const escaped = snapshotPath.replace(/'/g, "''");
      sourceDb.exec(`VACUUM INTO '${escaped}'`);
    } finally {
      sourceDb.close();
    }

    const checkDb = new DatabaseSync(snapshotPath, { readOnly: true });
    try {
      const integrity = checkDb.prepare('PRAGMA integrity_check;').get();
      if (!integrity || Object.values(integrity)[0] !== 'ok') {
        throw new Error('SQLite snapshot failed PRAGMA integrity_check.');
      }
    } finally {
      checkDb.close();
    }

    const dbBytes = fs.readFileSync(snapshotPath);
    const dbSha256 = sha256Buffer(dbBytes);

    const evidenceFiles = collectFiles(storageDir).map(({ relPath, fullPath }) => {
      const bytes = fs.readFileSync(fullPath);
      return {
        relPath,
        sha256: sha256Buffer(bytes),
        size: bytes.length,
        contentBase64: bytes.toString('base64')
      };
    });

    const payload = {
      version: 1,
      createdAt: new Date().toISOString(),
      sqlite: {
        filename: 'nyaayos.sqlite3',
        sha256: dbSha256,
        size: dbBytes.length,
        contentBase64: dbBytes.toString('base64')
      },
      storageFiles: evidenceFiles
    };

    const compressed = zlib.gzipSync(Buffer.from(JSON.stringify(payload), 'utf8'));
    const salt = crypto.randomBytes(16);
    const iv = crypto.randomBytes(12);
    const key = deriveKey(encryptionKey, salt);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const ciphertext = Buffer.concat([cipher.update(compressed), cipher.final()]);
    const authTag = cipher.getAuthTag();

    // Envelope: magic(8) + salt(16) + iv(12) + authTag(16) + ciphertext
    const magic = Buffer.from('NYAAYOS1', 'ascii');
    const envelope = Buffer.concat([magic, salt, iv, authTag, ciphertext]);

    fs.mkdirSync(path.dirname(outputFile), { recursive: true });
    fs.writeFileSync(outputFile, envelope, { mode: 0o600 });
    const archiveSha256 = sha256Buffer(envelope);
    fs.writeFileSync(`${outputFile}.sha256`, `${archiveSha256}  ${path.basename(outputFile)}\n`, { mode: 0o600 });

    return {
      outputFile,
      checksumFile: `${outputFile}.sha256`,
      archiveSha256,
      sqliteSha256: dbSha256,
      evidenceCount: evidenceFiles.length
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/**
 * Verify checksum, decrypt, decompress, verify manifest SHA-256s and SQLite integrity,
 * and restore into brand-new isolated restoreDataDir + restoreStorageDir.
 */
function restoreEncryptedBackup({ archiveFile, encryptionKey, restoreDataDir, restoreStorageDir }) {
  if (!fs.existsSync(archiveFile)) throw new Error('Backup archive does not exist.');

  const targetDbPath = path.join(restoreDataDir, 'nyaayos.sqlite3');
  if (fs.existsSync(targetDbPath) || fs.existsSync(`${targetDbPath}.restore`)) {
    throw new Error('Refusing to overwrite existing database in restoreDataDir.');
  }
  if (fs.existsSync(restoreStorageDir) && fs.readdirSync(restoreStorageDir).length > 0) {
    throw new Error('Refusing to overwrite non-empty restoreStorageDir.');
  }

  const envelope = fs.readFileSync(archiveFile);
  const checksumPath = `${archiveFile}.sha256`;
  if (fs.existsSync(checksumPath)) {
    const expectedHex = fs.readFileSync(checksumPath, 'utf8').trim().split(/\s+/)[0];
    const actualHex = sha256Buffer(envelope);
    if (!expectedHex || expectedHex !== actualHex) {
      throw new Error('Backup archive checksum mismatch.');
    }
  }

  if (envelope.length < 52 || envelope.subarray(0, 8).toString('ascii') !== 'NYAAYOS1') {
    throw new Error('Invalid or corrupted backup archive header.');
  }
  const salt = envelope.subarray(8, 24);
  const iv = envelope.subarray(24, 36);
  const authTag = envelope.subarray(36, 52);
  const ciphertext = envelope.subarray(52);

  const key = deriveKey(encryptionKey, salt);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  const compressed = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  const payload = JSON.parse(zlib.gunzipSync(compressed).toString('utf8'));

  if (!payload?.sqlite?.contentBase64 || !payload?.sqlite?.sha256) {
    throw new Error('Backup payload is missing SQLite snapshot.');
  }

  const dbBytes = Buffer.from(payload.sqlite.contentBase64, 'base64');
  if (sha256Buffer(dbBytes) !== payload.sqlite.sha256) {
    throw new Error('SQLite snapshot checksum mismatch inside archive.');
  }

  fs.mkdirSync(restoreDataDir, { recursive: true, mode: 0o700 });
  fs.mkdirSync(restoreStorageDir, { recursive: true, mode: 0o700 });

  fs.writeFileSync(targetDbPath, dbBytes, { mode: 0o600 });
  const checkDb = new DatabaseSync(targetDbPath, { readOnly: true });
  try {
    const integrity = checkDb.prepare('PRAGMA integrity_check;').get();
    if (!integrity || Object.values(integrity)[0] !== 'ok') {
      throw new Error('Restored SQLite database failed PRAGMA integrity_check.');
    }

    const restoredFiles = [];
    for (const file of (payload.storageFiles || [])) {
      const normalized = path.posix.normalize(file.relPath).replace(/^(\.\.\/)+/, '');
      const dest = path.resolve(restoreStorageDir, normalized);
      if (!dest.startsWith(path.resolve(restoreStorageDir) + path.sep)) {
        throw new Error(`Unsafe storage path in backup: ${file.relPath}`);
      }
      const bytes = Buffer.from(file.contentBase64, 'base64');
      if (sha256Buffer(bytes) !== file.sha256) {
        throw new Error(`Evidence file checksum mismatch: ${file.relPath}`);
      }
      fs.mkdirSync(path.dirname(dest), { recursive: true, mode: 0o700 });
      fs.writeFileSync(dest, bytes, { mode: 0o600 });
      restoredFiles.push({ relPath: normalized, sha256: file.sha256, dest });
    }

    // Verify every document / condition_evidence row referencing a storagePath exists and matches sha256
    const hasDocs = checkDb.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='documents'").get();
    let verifiedRowCount = 0;
    if (hasDocs) {
      const rows = checkDb.prepare('SELECT id, storagePath, fileHash FROM documents WHERE storagePath IS NOT NULL').all();
      for (const row of rows) {
        const expectedPath = path.resolve(restoreStorageDir, path.basename(String(row.storagePath)));
        const altPath = path.resolve(restoreStorageDir, String(row.storagePath).replace(/\\/g, '/'));
        const candidate = fs.existsSync(altPath) ? altPath : expectedPath;
        if (!fs.existsSync(candidate)) {
          throw new Error(`Restored DB references missing evidence file for document ${row.id}`);
        }
        if (row.fileHash) {
          const actualHash = sha256Buffer(fs.readFileSync(candidate));
          if (actualHash !== row.fileHash) {
            throw new Error(`Evidence hash mismatch for document ${row.id}`);
          }
        }
        verifiedRowCount++;
      }
    }

    return {
      restoredDbPath: targetDbPath,
      restoredStorageDir: restoreStorageDir,
      restoredFileCount: restoredFiles.length,
      verifiedRowCount
    };
  } finally {
    checkDb.close();
  }
}

module.exports = {
  createEncryptedBackup,
  restoreEncryptedBackup
};
