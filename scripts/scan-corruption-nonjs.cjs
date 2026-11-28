'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const BASELINE = 'fd47ba9';
const TEXT_EXTENSIONS = new Set(['.md', '.yml', '.yaml', '.css', '.conf', '.service', '.timer', '.sh', '.cjs', '.ps1', '.json', '.html', '.js']);
const SKIP_NAMES = new Set(['node_modules', '.git', '.secrets']);
const SKIP_PREFIXES = ['server/data/', 'server/storage/'];
const SWAPS = new Map([['b', ['d']], ['d', ['b', 'A']], ['H', ['S']], ['S', ['H']], ['A', ['d']], ['V', ['e']], ['e', ['V']]]);
const TOKEN = /[A-Za-z][A-Za-z']{2,}/g;

function readBaselineVocabulary() {
  const listing = execFileSync('git', ['ls-tree', '-r', '--name-only', BASELINE], { cwd: ROOT, encoding: 'utf8' });
  const words = new Set();
  for (const relative of listing.split(/\r?\n/).filter(Boolean)) {
    const ext = path.extname(relative).toLowerCase();
    const base = path.basename(relative);
    if (!TEXT_EXTENSIONS.has(ext) || /^\.env(?:\.|$)/i.test(base) || /\.(?:pem|key|sqlite3?|db|zip)$/i.test(base)) continue;
    if (relative.split(/[\\/]/).some(part => SKIP_NAMES.has(part)) || SKIP_PREFIXES.some(prefix => relative.replaceAll('\\', '/').startsWith(prefix))) continue;
    let content;
    try { content = execFileSync('git', ['show', `${BASELINE}:${relative}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }); }
    catch { continue; }
    for (const match of content.matchAll(TOKEN)) words.add(match[0].toLowerCase());
  }
  return words;
}

function walk(relativeDir) {
  const normalizedDir = relativeDir.replaceAll('\\', '/');
  const absolute = path.join(ROOT, normalizedDir);
  if (!fs.existsSync(absolute)) return [];
  return fs.readdirSync(absolute, { withFileTypes: true }).flatMap(entry => {
    if (entry.isDirectory() && SKIP_NAMES.has(entry.name)) return [];
    const rel = `${normalizedDir}/${entry.name}`;
    const full = path.join(ROOT, rel.replaceAll('/', path.sep));
    return entry.isDirectory() ? walk(rel) : TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase()) ? [rel] : [];
  });
}

const targetFiles = new Set([
  ...walk('scripts'),
  ...walk('deploy'),
  ...walk('docs'),
  ...walk('public/legal'),
  ...walk('.github/workflows'),
  'server/nginx-nyaayos.conf', 'package.json', 'server/package.json',
  'tailwind.config.js', 'postcss.config.js', 'src/index.css',
  'CHANGELOG.md', 'SECURITY_REPORT.md', 'README.md', 'SECURITY.md', 'CORRUPTION_FIXES.md'
]);
targetFiles.delete('scripts/scan-corruption-nonjs.cjs');

const baselineWords = readBaselineVocabulary();
const hits = [];
for (const relative of [...targetFiles].filter(file => fs.existsSync(path.join(ROOT, file))).sort()) {
  const content = fs.readFileSync(path.join(ROOT, relative.replaceAll('/', path.sep)), 'utf8');
  const lines = content.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    for (const match of lines[index].matchAll(TOKEN)) {
      const word = match[0];
      const lower = word.toLowerCase();
      if (baselineWords.has(lower)) continue;
      for (let pos = 0; pos < word.length; pos += 1) {
        for (const replacement of SWAPS.get(word[pos]) || []) {
          const candidate = `${word.slice(0, pos)}${replacement}${word.slice(pos + 1)}`;
          if (baselineWords.has(candidate.toLowerCase())) {
            hits.push(`${relative}:${index + 1}\t${word}\t${candidate}`);
            pos = word.length;
            break;
          }
        }
      }
    }
  }
}

console.log(`BASELINE=${BASELINE} FILES=${targetFiles.size} CANDIDATES=${hits.length}`);
for (const hit of hits) console.log(hit);
console.log('LEGAL_TEXT_REVIEW=public/legal/legal-content.js (English/Hindi legal wording requires human review; Hindi spell/content is not automatically judged by this Latin-token scan)');
