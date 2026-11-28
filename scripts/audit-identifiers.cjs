'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');
const SOURCE_DIRS = ['server', 'src', 'tests', 'scripts', 'public'];
const EXTENSIONS = new Set(['.js', '.jsx', '.cjs', '.mjs', '.ts', '.tsx']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'storage', 'data', '.secrets']);
const COMMON = `req res body path isAbsolute Service service include includes length headers header setHeader randomBytes randomUUID dirname cwd resolve join basename role roles ownerId tenantId landlordId assignedAdvocateId verifiedAdvocate token_version createdAt updatedAt password passwordHash session expiresAt digest create delete update find filter startsWith endsWith Number Math Buffer Array isArray Request Response express require module process sqliteDb tokenVersion registeredUnderAct recordAuditLog getUserById getTenancyById consentAccepted permission remove decision upload download documentId pdfGenerator readUInt16BE readUInt32BE production candidate end error status method cookie origin passwordMatches expected signature useState useRef handleSubmit onSubmit setSelectedFileName fileInputRef headersSent toLocaleDateString getRentRecords createRentRecord amountPaid period delivery verifiedAdvocate anonymized removedFiles retained responder respondedAt closedAt`.split(/\s+/);

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) return [];
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : EXTENSIONS.has(path.extname(entry.name)) ? [full] : [];
  });
}

function editDistanceAtMostOne(a, b) {
  a = a.toLowerCase();
  b = b.toLowerCase();
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length === b.length) { i++; j++; }
    else if (a.length > b.length) i++;
    else j++;
  }
  return edits + (i < a.length || j < b.length ? 1 : 0) === 1;
}

const files = SOURCE_DIRS.flatMap(dir => walk(path.join(ROOT, dir)));
const occurrences = new Map();
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const extension = path.extname(file).toLowerCase();
  const kind = extension === '.tsx' ? ts.ScriptKind.TSX : extension === '.jsx' ? ts.ScriptKind.JSX : ts.ScriptKind.JS;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
  const relative = path.relative(ROOT, file).replaceAll(path.sep, '/');
  function visit(node) {
    if (ts.isIdentifier(node)) {
      const row = occurrences.get(node.text) || { count: 0, refs: [] };
      row.count++;
      row.refs.push(`${relative}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}`);
      occurrences.set(node.text, row);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

const singletons = [...occurrences].filter(([, value]) => value.count === 1).sort(([a], [b]) => a.localeCompare(b));
const near = [];
for (const [name, value] of occurrences) {
  if (name.length < 3) continue;
  const candidates = COMMON.filter(word => editDistanceAtMostOne(name, word));
  if (candidates.length) near.push({ name, refs: value.refs, candidates });
}
near.sort((a, b) => a.name.localeCompare(b.name));
console.log(`FILES=${files.length} IDENTIFIERS=${occurrences.size} SINGLETONS=${singletons.length} NEAR_COMMON=${near.length}`);
if (!process.argv.includes('--near-only')) {
  console.log('\nSINGLE_USE_IDENTIFIERS_AND_PROPERTIES');
  for (const [name, value] of singletons) console.log(`${name}\t${value.refs[0]}`);
}
console.log('\nONE_CHARACTER_FROM_COMMON_NAMES');
for (const item of near) console.log(`${item.name}\t${item.refs.join(',')}\t${item.candidates.join('|')}`);
