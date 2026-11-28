#!/usr/bin/env node
'use strict';

const os = require('node:os');
const db = require('../server/db');

const [emailArg, roleArg] = process.argv.slice(2);
const email = String(emailArg || '').trim().toLowerCase();
const role = String(roleArg || '').trim().toLowerCase();
if (!email || !['advocate', 'admin'].includes(role)) {
  console.error('Usage: node scripts/grant-role.js <email> <advocate|admin>');
  process.exit(2);
}
if (!db.isUsingSqlite()) {
  console.error('Role provisioning requires SQLite. No changes were made.');
  process.exit(2);
}
const user = db.getUserByEmail(email);
if (!user) {
  console.error('No matching account was found.');
  process.exit(1);
}
const actor = `offline:${os.userInfo().username}`;
db.updateUserRole(user.uid, role, actor);
console.log(`Updated account role to ${role}; existing sessions were revoked.`);
