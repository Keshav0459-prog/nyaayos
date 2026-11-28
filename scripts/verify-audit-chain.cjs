#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'server', 'data');
const sqliteFile = path.join(dataDir, 'nyaayos.sqlite3');
if (fs.existsSync(sqliteFile)) {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(sqliteFile, { readOnly: true });
  const rows = db.prepare('SELECT id, action, actorUid, targetId, details, jurisdiction, timestamp, previousHash, entryHash FROM audit_logs ORDER BY rowid').all();
  let previous = 'GENESIS';
  for (const row of rows) {
    if (!row.entryHash) throw new Error('Legacy audit entry has no hash; chain cannot be verified across the legacy boundary.');
    const canonical = JSON.stringify({ id: row.id, action: row.action, actorUid: row.actorUid, targetId: row.targetId, details: row.details, jurisdiction: row.jurisdiction, timestamp: row.timestamp, previousHash: previous });
    const expected = crypto.createHash('sha256').update(canonical).digest('hex');
    if (row.previousHash !== previous || row.entryHash !== expected) throw new Error('Audit chain verification failed.');
    previous = row.entryHash;
  }
  db.close();
  console.log(`Verified ${rows.length} audit entries.`);
  process.exit(0);
}
const jsonFile = path.join(dataDir, 'auditLogs.json');
if (fs.existsSync(jsonFile)) {
  const rows = JSON.parse(fs.readFileSync(jsonFile, 'utf8')).reverse();
  let previous = 'GENESIS';
  for (const row of rows) {
    const { entryHash, ...canonical } = row;
    const expected = crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
    if (!entryHash || row.previousHash !== previous || entryHash !== expected) throw new Error('Audit chain verification failed.');
    previous = entryHash;
  }
  console.log(`Verified ${rows.length} audit entries.`);
  process.exit(0);
}
console.error('Audit log store was not found.');
process.exit(2);
