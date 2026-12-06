#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const db = require('../server/db');
const oci = require('../server/ociObjectStorage');

if (!oci.isConfigured()) {
  console.error('OCI Object Storage env vars not set (OCI_S3_ENDPOINT, OCI_S3_ACCESS_KEY, OCI_S3_SECRET_KEY).');
  process.exit(1);
}

const STORAGE_DIR = process.env.STORAGE_DIR || path.join(__dirname, '..', 'server', 'storage');

(async () => {
  const overview = db.getDatabaseOverview();
  const docsTable = overview.tables.find(t => t.name === 'documents');
  const files = fs.existsSync(STORAGE_DIR) ? fs.readdirSync(STORAGE_DIR) : [];
  let uploaded = 0;

  for (const file of files) {
    const fullPath = path.join(STORAGE_DIR, file);
    if (!fs.statSync(fullPath).isFile()) continue;
    const buf = fs.readFileSync(fullPath);
    const ext = path.extname(file).toLowerCase();
    const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.png' ? 'image/png' : 'application/pdf';
    const res = await oci.putObject(file, buf, mime);
    uploaded++;
    console.log(`Uploaded to nyaayos-vault: ${res.objectKey} (${buf.length} bytes)`);
  }
  console.log(`Total synced to OCI Object Storage (nyaayos-vault): ${uploaded} files (DB docs: ${docsTable?.count || 0})`);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
