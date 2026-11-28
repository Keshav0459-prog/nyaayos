#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const ignoredDirs = new Set(['node_modules', '.git', 'dist']);
const patterns = [/\.env(?:\.|$)/i, /\.pem$/i, /\.key$/i, /\.secrets/i, /\.zip$/i, /\.tar(?:\.gz)?$/i, /\.pdf$/i, /\.sqlite(?:3)?(?:-|$)/i, /\.db(?:-|$)/i];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    const full = path.join(dir, entry.name);
    const rel = path.relative(root, full).split(path.sep).join('/');
    if (entry.isDirectory()) {
      if (!ignoredDirs.has(entry.name)) walk(full);
    } else if (patterns.some(pattern => pattern.test(entry.name))) {
      console.log(rel);
    }
  }
}
walk(root);
