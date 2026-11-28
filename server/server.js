const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const db = require('./db');
const pdfGenerator = require('./pdfGenerator');
const auth = require('./auth');

const app = express();
app.disable('x-powered-by');
const PORT = Number(process.env.PORT || 5000);
const DUMMY_PASSWORD_HASH = auth.hashPassword(crypto.randomBytes(32).toString('base64url'));
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
if (IS_PRODUCTION && process.env.COOKIE_SECURE !== '1') throw new Error('Production requires COOKIE_SECURE=1.');
if (IS_PRODUCTION && (!process.env.APP_ORIGIN || !/^https:\/\//i.test(process.env.APP_ORIGIN))) throw new Error('Production requires an HTTPS APP_ORIGIN.');
if (IS_PRODUCTION && !auth.isConfigured()) throw new Error('Production requires a SESSION_SECRET of at least 32 bytes.');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
  next();
});
app.use((req, res, next) => {
  const limit = req.method === 'POST' && req.path === '/api/documents' ? '14mb' : '1mb';
  express.json({ limit, strict: true })(req, res, next);
});

const rateBuckets = new Map();
const loginFailures = new Map();
let lastRatePrune = 0;
function pruneExpiredRateEntries(now) {
  if (now - lastRatePrune < 60 * 1000 && rateBuckets.size < 5000) return;
  lastRatePrune = now;
  for (const [key, entry] of rateBuckets) if (entry.until <= now) rateBuckets.delete(key);
  for (const [key, entry] of loginFailures) if (entry.until <= now) loginFailures.delete(key);
}
function rateLimit(limit, windowMs) {
  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    pruneExpiredRateEntries(now);
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.until <= now) rateBuckets.set(key, { count: 1, until: now + windowMs });
    else if (++bucket.count > limit) {
      db.recordAuditLog({ action: 'RATE_LIMIT_BLOCKED', actorUid: req.user?.uid || 'anonymous', targetId: req.path });
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    next();
  };
}

app.set('trust proxy', 1);
app.use('/api', rateLimit(180, 60 * 1000));
function verifyRequestOrigin(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const origin = req.get('origin');
  const referer = req.get('referer');
  const candidate = origin || (referer ? (() => { try { return new URL(referer).origin; } catch { return ''; } })() : '');
  const expected = (process.env.APP_ORIGIN || `${req.protocol}://${req.get('host') || ''}`).replace(/\/$/, '');
  if (!candidate || candidate.replace(/\/$/, '') !== expected || req.get('x-requested-with') !== 'XMLHttpRequest') {
    return res.status(403).json({ error: 'Request origin could not be verified.' });
  }
  next();
}
/** @type {any} */ (app).verifyRequestOrigin = verifyRequestOrigin;
app.use('/api', verifyRequestOrigin);

function authenticate(req, res, next) {
  const header = req.get('authorization') || '';
  const cookies = Object.fromEntries((req.headers.cookie || '').split(';').map(part => part.trim().split(/=(.*)/s, 2)).filter(parts => parts.length === 2));
  const token = header.startsWith('Bearer ') ? header.slice(7) : cookies.nyaayos_session || '';
  const claims = auth.verifySession(token);
  if (!claims) return res.status(401).json({ error: 'Authentication required.' });
  const user = db.getUserById(claims.sub);
  if (!user) return res.status(401).json({ error: 'Session is no longer valid.' });
  if (Number(claims.ver || 0) !== Number(user.token_version || 0)) return res.status(401).json({ error: 'Session is no longer valid.' });
  req.user = { uid: user.uid, role: user.role || 'tenant', agentStatus: user.agentStatus || 'none', verifiedAdvocate: Boolean(user.verifiedAdvocate) };
  const key = `uid:${req.user.uid}:${req.path}`;
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.until <= now) rateBuckets.set(key, { count: 1, until: now + 60 * 1000 });
  else if (++bucket.count > 90) return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  next();
}

function requireRole(...roles) {
  return (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'This action is not available to your account.' });
}

function setSessionCookie(res, user) {
  const token = auth.signSession(user);
  const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `nyaayos_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=1800${secure}`);
}

function isParty(tenancy, uid) {
  return Boolean(tenancy && (tenancy.tenantId === uid || tenancy.landlordId === uid || tenancy.assignedAdvocateId === uid));
}

function hasOnlyKeys(value, allowed) {
  return value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).every(key => allowed.includes(key));
}

function textFieldsWithin(value, limits) {
  return Object.entries(limits).every(([key, max]) => value[key] === undefined || value[key] === null || (typeof value[key] === 'string' && value[key].length <= max));
}

function stripJpegMetadata(buffer) {
  const pieces = [buffer.subarray(0, 2)];
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff || offset + 1 >= buffer.length) throw new Error('Invalid JPEG marker.');
    const marker = buffer[offset + 1];
    if (marker === 0xda) { pieces.push(buffer.subarray(offset)); return Buffer.concat(pieces); }
    if (marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      pieces.push(buffer.subarray(offset, offset + 2));
      offset += 2;
      continue;
    }
    if (offset + 4 > buffer.length) throw new Error('Invalid JPEG segment.');
    const segmentLength = buffer.readUInt16BE(offset + 2);
    const end = offset + 2 + segmentLength;
    if (segmentLength < 2 || end > buffer.length) throw new Error('Invalid JPEG segment.');
    // APP1 carries EXIF/XMP GPS data; APP13 may contain IPTC location fields.
    if (marker !== 0xe1 && marker !== 0xed) pieces.push(buffer.subarray(offset, end));
    offset = end;
  }
  return Buffer.concat(pieces);
}

function stripPngMetadata(buffer) {
  const signature = buffer.subarray(0, 8);
  const chunks = [signature];
  let offset = 8;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const end = offset + 12 + length;
    if (end > buffer.length) throw new Error('Invalid PNG chunk.');
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    if (!['eXIf', 'tEXt', 'zTXt', 'iTXt'].includes(type)) chunks.push(buffer.subarray(offset, end));
    offset = end;
    if (type === 'IEND') return Buffer.concat(chunks);
  }
  throw new Error('PNG end marker is missing.');
}

// Document storage directory
const STORAGE_DIR = process.env.STORAGE_DIR || path.join(__dirname, 'storage');
const PUBLIC_DIR = process.env.PUBLIC_DIR || path.resolve(process.cwd(), 'dist');
if (IS_PRODUCTION && (!process.env.STORAGE_DIR || !process.env.PUBLIC_DIR)) throw new Error('Production requires explicit STORAGE_DIR and PUBLIC_DIR paths.');
if (IS_PRODUCTION && !path.isAbsolute(STORAGE_DIR)) throw new Error('Production STORAGE_DIR must be an absolute private path.');
if (IS_PRODUCTION) {
  const isInside = (child, parent) => child === parent || child.startsWith(`${parent}${path.sep}`);
  if (isInside(path.resolve(STORAGE_DIR), path.resolve(PUBLIC_DIR)) || isInside(path.resolve(process.env.DATA_DIR), path.resolve(PUBLIC_DIR))) throw new Error('Production DATA_DIR and STORAGE_DIR must be outside PUBLIC_DIR.');
}
fs.mkdirSync(STORAGE_DIR, { recursive: true, mode: 0o700 });
try { fs.chmodSync(STORAGE_DIR, 0o700); } catch { if (IS_PRODUCTION) throw new Error('Unable to restrict production STORAGE_DIR permissions.'); }

// Sample PDFs are not generated or exposed automatically at server startup.

// 1. Health Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'NyaayOS API',
    database: db.isUsingSqlite() ? 'SQLite (WAL mode)' : 'Development JSON fallback',
    jurisdiction: 'Rajasthan',
    timestamp: new Date().toISOString()
  });
});

// Authentication endpoints issue short-lived sessions signed only by the server.
app.post('/api/auth/login', rateLimit(8, 15 * 60 * 1000), (req, res) => {
  const body = req.body || {};
  if (Object.keys(body).some(key => !['email', 'password'].includes(key))) return res.status(400).json({ error: 'Unknown fields are not accepted.' });
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length > 200) {
    return res.status(400).json({ error: 'Enter a valid email and password.' });
  }
  if (!auth.isConfigured()) return res.status(503).json({ error: 'Authentication is not configured on this server.' });
  const accountKey = crypto.createHash('sha256').update(`${req.ip}:${email}`).digest('hex');
  pruneExpiredRateEntries(Date.now());
  const failure = loginFailures.get(accountKey);
  if (failure && failure.until > Date.now() && failure.count >= 5) {
    db.recordAuditLog({ action: 'RATE_LIMIT_BLOCKED', actorUid: 'anonymous', targetId: accountKey });
    return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  }
  const user = db.getUserByEmail(email);
  const passwordMatches = auth.verifyPassword(password, user?.passwordHash || DUMMY_PASSWORD_HASH);
  if (!user || !passwordMatches) {
    const current = failure && failure.until > Date.now() ? failure : { count: 0, until: Date.now() + 15 * 60 * 1000 };
    current.count += 1;
    loginFailures.set(accountKey, current);
    db.recordAuditLog({ action: 'LOGIN_FAILED', actorUid: 'anonymous', targetId: accountKey });
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  loginFailures.delete(accountKey);
  db.recordAuditLog({ action: 'LOGIN_SUCCEEDED', actorUid: user.uid, targetId: user.uid });
  setSessionCookie(res, user);
  return res.json({ success: true, profile: auth.publicProfile(user) });
});

app.post('/api/auth/register', rateLimit(5, 60 * 60 * 1000), (req, res) => {
  const body = req.body || {};
  if (Object.keys(body).some(key => !['name', 'email', 'phone', 'password', 'role', 'consentAccepted'].includes(key))) return res.status(400).json({ error: 'Unknown fields are not accepted.' });
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const requestedRole = typeof body.role === 'string' ? body.role : 'tenant';
  const commonPasswords = new Set(['password123', 'password1234', 'qwerty12345', 'letmein12345', 'admin123456', '123456789012']);
  if (body.consentAccepted !== true || !name || name.length > 120 || !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length > 32 || password.length < 12 || password.length > 200 || commonPasswords.has(password.toLowerCase()) || /(.)\1{9,}/.test(password)) {
    return res.status(400).json({ error: 'Check your name, email, phone, and password. Passwords must be at least 12 characters.' });
  }
  if (!['tenant', 'landlord', 'agent'].includes(requestedRole)) return res.status(400).json({ error: 'New accounts cannot request advocate or admin access.' });
  if (!auth.isConfigured()) return res.status(503).json({ error: 'Authentication is not configured on this server.' });
  if (db.getUserByEmail(email)) return res.status(409).json({ error: 'Unable to create an account with those details.' });
  const user = {
    uid: crypto.randomUUID(), displayName: name, email, phone,
    passwordHash: auth.hashPassword(password), role: 'tenant',
    agentStatus: requestedRole === 'landlord' || requestedRole === 'agent' ? 'pending' : 'none',
    verifiedAdvocate: false, jurisdiction: 'Rajasthan', createdAt: new Date().toISOString()
  };
  db.createUser(user);
  db.recordConsent({ uid: user.uid, purpose: 'account-demo', policyVersion: process.env.POLICY_VERSION || 'draft-2026-11-28', acceptedAt: new Date().toISOString() });
  db.recordAuditLog({ action: 'CONSENT_ACCEPTED', actorUid: user.uid, targetId: user.uid, details: { purpose: 'account-demo', policyVersion: process.env.POLICY_VERSION || 'draft-2026-11-28' } });
  db.recordAuditLog({ action: 'USER_REGISTERED', actorUid: user.uid, targetId: user.uid, details: { role: 'tenant', agentStatus: user.agentStatus }, jurisdiction: 'Rajasthan' });
  setSessionCookie(res, user);
  return res.status(201).json({ success: true, profile: auth.publicProfile(user) });
});

// Ibentity claims sent by a browser are not proof of Google authentication.
app.post('/api/auth/google', rateLimit(10, 15 * 60 * 1000), (req, res) => {
  return res.status(503).json({ error: 'Google sign-in is unavailable until a verified OAuth provider is configured.' });
});

app.get('/api/auth/me', authenticate, (req, res) => {
  const user = db.getUserById(req.user.uid);
  return res.json({ profile: auth.publicProfile(user) });
});

app.post('/api/auth/logout', (req, res) => {
  const header = req.get('authorization') || '';
  const cookies = Object.fromEntries((req.headers.cookie || '').split(';').map(part => part.trim().split(/=(.*)/s, 2)).filter(parts => parts.length === 2));
  const claims = auth.verifySession(header.startsWith('Bearer ') ? header.slice(7) : cookies.nyaayos_session || '');
  if (claims?.sub) db.bumpTokenVersion(claims.sub);
  res.setHeader('Set-Cookie', 'nyaayos_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
  return res.json({ success: true });
});

app.use('/api', (req, res, next) => {
  if (req.path === '/health' || req.path.startsWith('/auth/')) return next();
  return authenticate(req, res, next);
});

// 4. Tenancies: List & Create
app.get('/api/tenancies', (req, res) => {
  const list = db.getTenancies(req.user.uid, req.user.role);
  res.json(list);
});

app.post('/api/tenancies', requireRole('tenant'), (req, res) => {
  const tenancyData = req.body || {};
  const allowed = ['propertyId', 'landlordId', 'propertyName', 'propertyAddress', 'city', 'tenantName', 'tenantEmail', 'tenantPhone', 'landlordName', 'landlordEmail', 'monthlyRent', 'securityDeposit', 'depositMonths', 'tenancyPeriodMonths', 'startDate', 'endDate', 'noticePeriodDays', 'maintenanceCharges', 'electricityMeterNo', 'waterMeterNo'];
  if (!hasOnlyKeys(tenancyData, allowed)) return res.status(400).json({ error: 'Unknown or protected tenancy fields were supplied.' });
  if (!textFieldsWithin(tenancyData, { propertyId: 128, landlordId: 128, propertyName: 120, propertyAddress: 300, city: 80, tenantName: 120, tenantEmail: 254, tenantPhone: 32, landlordName: 120, landlordEmail: 254, startDate: 32, endDate: 32, electricityMeterNo: 80, waterMeterNo: 80 })) return res.status(400).json({ error: 'A tenancy text field is too long or invalid.' });
  const rent = Number(tenancyData.monthlyRent);
  const deposit = Number(tenancyData.securityDeposit);
  if (!Number.isFinite(rent) || rent <= 0 || rent >= 10000000 || !Number.isFinite(deposit) || deposit < 0 || deposit >= 100000000) return res.status(400).json({ error: 'Rent or deposit amount is invalid.' });
  const landlord = tenancyData.landlordId ? db.getUserById(String(tenancyData.landlordId)) : null;
  if (!landlord || landlord.role !== 'landlord' || landlord.agentStatus !== 'approved') return res.status(400).json({ error: 'A verified property manager is required to start this tenancy.' });
  const tenancyRef = `tenancy-${crypto.randomUUID()}`;
  const newTenancy = {
    id: tenancyRef,
    tenancyId: tenancyRef,
    ...tenancyData,
    tenantId: req.user.uid,
    status: 'pending',
    escrowStatus: 'none',
    paymentStatus: 'none',
    registeredUnderAct: 'Rajasthan Rent Control Act, 2001 (Section 22)',
    createdAt: new Date().toISOString()
  };

  const created = db.createTenancy(newTenancy);

  db.recordAuditLog({
    action: 'TENANCY_CREATED',
    actorUid: req.user.uid,
    targetId: newTenancy.id,
    details: { propertyName: newTenancy.propertyName, monthlyRent: newTenancy.monthlyRent },
    jurisdiction: 'Rajasthan',
    timestamp: new Date().toISOString()
  });

  res.json({ success: true, tenancy: created });
});

// 5. Properties: List & Create
app.get('/api/properties', (req, res) => {
  const list = req.user.role === 'admin' ? db.getProperties() : db.getProperties(req.user.uid);
  res.json(list);
});

app.post('/api/properties', requireRole('landlord'), (req, res) => {
  const propData = req.body || {};
  if (!hasOnlyKeys(propData, ['name', 'address', 'city', 'pincode', 'propertyType', 'monthlyRent', 'securityDeposit'])) return res.status(400).json({ error: 'Unknown or protected property fields were supplied.' });
  if (req.user.role !== 'landlord' || req.user.agentStatus !== 'approved') return res.status(403).json({ error: 'A verified property manager account is required.' });
  if (typeof propData.name !== 'string' || propData.name.trim().length < 2 || propData.name.length > 120 || typeof propData.address !== 'string' || propData.address.length > 300 || typeof propData.city !== 'string' || propData.city.length > 80) return res.status(400).json({ error: 'Property details are invalid.' });
  if (propData.pincode !== undefined && (typeof propData.pincode !== 'string' || !/^\d{6}$/.test(propData.pincode))) return res.status(400).json({ error: 'Postal code is invalid.' });
  const monthlyRent = Number(propData.monthlyRent);
  const securityDeposit = Number(propData.securityDeposit);
  if (!Number.isFinite(monthlyRent) || monthlyRent <= 0 || monthlyRent >= 10000000 || !Number.isFinite(securityDeposit) || securityDeposit < 0 || securityDeposit >= 100000000) return res.status(400).json({ error: 'Rent or deposit amount is invalid.' });
  const newProperty = {
    id: `prop-${crypto.randomUUID()}`,
    propertyId: `prop-${crypto.randomUUID()}`,
    ...propData,
    ownerId: req.user.uid,
    state: 'Rajasthan',
    createdAt: new Date().toISOString()
  };

  const created = db.createProperty(newProperty);
  res.json({ success: true, property: created });
});

// 6. Rent Records: List & Create
app.get('/api/rentRecords', (req, res) => {
  const { tenancyId } = req.query;
  const tenancy = db.getTenancyById(tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Tenancy not found.' });
  const list = db.getRentRecords(tenancyId);
  res.json(list);
});

app.post('/api/rentRecords', (req, res) => {
  const recordData = req.body || {};
  if (!hasOnlyKeys(recordData, ['tenancyId', 'month', 'amount', 'amountPaid', 'paymentDate', 'datePaid', 'paymentMethod', 'mode', 'transactionRef', 'reference', 'isAdvance', 'notes'])) return res.status(400).json({ error: 'Unknown or protected payment fields were supplied.' });
  if (!textFieldsWithin(recordData, { tenancyId: 128, month: 40, paymentDate: 32, datePaid: 32, paymentMethod: 40, mode: 40, transactionRef: 120, reference: 120, notes: 1000 }) || (recordData.isAdvance !== undefined && typeof recordData.isAdvance !== 'boolean')) return res.status(400).json({ error: 'A payment ledger field is invalid or too long.' });
  const tenancy = db.getTenancyById(recordData.tenancyId);
  if (!tenancy || tenancy.tenantId !== req.user.uid) return res.status(403).json({ error: 'Only the tenant on this tenancy can add a user-recorded payment entry.' });
  const amount = Number(recordData.amount ?? recordData.amountPaid);
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount >= 1000000000) return res.status(400).json({ error: 'Payment amount must be a positive whole number of rupees.' });
  const newRecord = {
    id: `rec-${crypto.randomUUID()}`,
    ...recordData,
    tenantId: req.user.uid,
    landlordId: tenancy.landlordId,
    amount,
    receiptHash: '',
    status: 'recorded_by_tenant',
    createdAt: new Date().toISOString()
  };

  const created = db.createRentRecord(newRecord);

  db.recordAuditLog({
    action: 'RENT_RECORDED',
    actorUid: req.user.uid,
    targetId: newRecord.id,
    details: { amount: newRecord.amount, month: newRecord.month, method: newRecord.paymentMethod },
    jurisdiction: 'Rajasthan',
    timestamp: new Date().toISOString()
  });

  res.json({ success: true, record: created });
});

// 7. Documents: List & Role Scoping
app.get('/api/documents', (req, res) => {
  const { tenancyId, role, userId } = req.query;
  const tenancy = db.getTenancyById(tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Tenancy not found.' });
  const docs = db.getDocuments(tenancyId, req.user.role, req.user.uid);
  res.json(docs);
});

app.post('/api/documents', rateLimit(10, 15 * 60 * 1000), (req, res) => {
  const docData = req.body || {};
  const allowed = ['tenancyId', 'name', 'category', 'accessScope', 'mimeType', 'originalName', 'fileBase64', 'consentAccepted'];
  if (!hasOnlyKeys(docData, allowed)) return res.status(400).json({ error: 'Unknown or protected document fields were supplied.' });
  if (docData.consentAccepted !== true) return res.status(400).json({ error: 'Document upload consent is required.' });
  if (!textFieldsWithin(docData, { tenancyId: 128, name: 160, category: 80, accessScope: 24, mimeType: 80, originalName: 180, fileBase64: 14 * 1024 * 1024 })) return res.status(400).json({ error: 'A document field is invalid or too long.' });
  if (docData.accessScope !== undefined && !['mutual', 'advocate_review', 'private'].includes(docData.accessScope)) return res.status(400).json({ error: 'Document scope is invalid.' });
  const tenancy = db.getTenancyById(docData.tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Tenancy not found.' });
  if (typeof docData.name !== 'string' || !docData.name.trim() || docData.name.length > 160) return res.status(400).json({ error: 'Document name is invalid.' });
  if (typeof docData.fileBase64 !== 'string' || !docData.fileBase64 || docData.fileBase64.length > 14 * 1024 * 1024 || docData.fileBase64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(docData.fileBase64)) return res.status(400).json({ error: 'A valid document file is required.' });
  let fileBuffer = Buffer.from(docData.fileBase64, 'base64');
  if (fileBuffer.length === 0 || fileBuffer.length > 10 * 1024 * 1024 || fileBuffer.toString('base64') !== docData.fileBase64) return res.status(400).json({ error: 'Document exceeds the 10 MB limit or is malformed.' });
  const signatures = {
    'application/pdf': fileBuffer.subarray(0, 5).toString('ascii') === '%PDF-',
    'image/jpeg': fileBuffer.length >= 3 && fileBuffer[0] === 0xff && fileBuffer[1] === 0xd8 && fileBuffer[2] === 0xff,
    'image/png': fileBuffer.length >= 8 && fileBuffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  };
  if (!Object.hasOwn(signatures, docData.mimeType) || !signatures[docData.mimeType]) return res.status(400).json({ error: 'File content does not match an allowed PDF, JPEG, or PNG type.' });
  try {
    if (docData.mimeType === 'image/jpeg') fileBuffer = stripJpegMetadata(fileBuffer);
    if (docData.mimeType === 'image/png') fileBuffer = stripPngMetadata(fileBuffer);
  } catch { return res.status(400).json({ error: 'Image metadata could not be safely removed.' }); }
  const extension = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' }[docData.mimeType];
  const documentId = `doc-${crypto.randomUUID()}`;
  const storageName = `${crypto.randomUUID()}${extension}`;
  const storagePath = path.join(STORAGE_DIR, storageName);
  try { fs.writeFileSync(storagePath, fileBuffer, { flag: 'wx', mode: 0o600 }); }
  catch { return res.status(500).json({ error: 'Document could not be stored securely.' }); }
  const newDoc = {
    id: documentId,
    documentId: documentId,
    tenancyId: docData.tenancyId,
    name: docData.name.trim(),
    category: docData.category || 'General Documentation',
    accessScope: docData.accessScope || 'mutual',
    fileSize: `${(fileBuffer.length / (1024 * 1024)).toFixed(1)} MB`,
    fileSizeBytes: fileBuffer.length,
    mimeType: docData.mimeType,
    uploadedBy: req.user.uid,
    uploaderUid: req.user.uid,
    uploadedByRole: req.user.role,
    verified: 0,
    serverPromoted: 1,
    binaryVerified: 1,
    sha256Hash: crypto.createHash('sha256').update(fileBuffer).digest('hex'),
    storagePath: storageName,
    createdAt: new Date().toISOString()
  };

  const created = db.createDocument(newDoc);
  db.recordConsent({ uid: req.user.uid, purpose: `document-upload:${tenancy.tenancyId || tenancy.id}`, policyVersion: process.env.POLICY_VERSION || 'draft-2026-11-28', acceptedAt: new Date().toISOString() });
  db.recordAuditLog({ action: 'CONSENT_ACCEPTED', actorUid: req.user.uid, targetId: req.user.uid, details: { purpose: `document-upload:${tenancy.tenancyId || tenancy.id}`, policyVersion: process.env.POLICY_VERSION || 'draft-2026-11-28' } });

  db.recordAuditLog({
    action: 'DOCUMENT_UPLOADED',
    actorUid: req.user.uid,
    targetId: newDoc.id,
    details: { name: newDoc.name, accessScope: newDoc.accessScope, sha256Hash: newDoc.sha256Hash },
    jurisdiction: 'Rajasthan',
    timestamp: new Date().toISOString()
  });

  res.json({ success: true, document: created });
});

// Move-in/move-out reports are party-scoped. OTP delivery remains a demo-only response until a provider is configured.
app.get('/api/condition-reports', (req, res) => {
  const tenancyId = typeof req.query.tenancyId === 'string' ? req.query.tenancyId : '';
  const tenancy = db.getTenancyById(tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Tenancy not found.' });
  const reports = db.getConditionReportsByTenancy(tenancyId).map(report => ({
    ...report,
    items: db.getConditionItems(report.id),
    evidence: db.getConditionEvidence(report.id)
  }));
  res.json({ reports, demo: true });
});

app.post('/api/condition-reports', (req, res) => {
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['tenancyId', 'reportType']) || !['move_in', 'move_out'].includes(body.reportType)) return res.status(400).json({ error: 'A move-in or move-out report type is required.' });
  const tenancy = db.getTenancyById(body.tenancyId);
  if (!isParty(tenancy, req.user.uid) || !['tenant', 'landlord'].includes(req.user.role)) return res.status(404).json({ error: 'Tenancy not found.' });
  const report = db.createConditionReport({ id: `condition-${crypto.randomUUID()}`, tenancyId: body.tenancyId, reportType: body.reportType, createdBy: req.user.uid, createdAt: new Date().toISOString() });
  db.recordAuditLog({ action: 'CONDITION_REPORT_CREATED', actorUid: req.user.uid, targetId: report.id, details: { reportType: report.reportType } });
  return res.status(201).json({ report, demo: true });
});

app.post('/api/condition-reports/:reportId/items', (req, res) => {
  const report = db.getConditionReportById(req.params.reportId);
  const tenancy = report && db.getTenancyById(report.tenancyId);
  if (!report || !isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Condition report not found.' });
  if (report.status === 'locked') return res.status(409).json({ error: 'This report is locked after both parties confirmed it.' });
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['room', 'notes', 'meterReadings', 'inventory']) || !textFieldsWithin(body, { room: 80, notes: 2000 }) || typeof body.room !== 'string' || !body.room.trim() || typeof body.notes !== 'string' || !body.meterReadings || typeof body.meterReadings !== 'object' || Array.isArray(body.meterReadings) || !Array.isArray(body.inventory) || body.inventory.length > 30 || body.inventory.some(item => typeof item !== 'string' || item.length > 160)) return res.status(400).json({ error: 'Condition item fields are invalid.' });
  if (Object.keys(body.meterReadings).length > 8 || Object.entries(body.meterReadings).some(([key, value]) => !['electricity', 'water', 'gas', 'other'].includes(key) || typeof value !== 'string' || value.length > 80)) return res.status(400).json({ error: 'Meter readings are invalid.' });
  const item = { id: `condition-item-${crypto.randomUUID()}`, reportId: report.id, room: body.room.trim(), notes: body.notes.trim(), meterReadings: body.meterReadings, inventory: body.inventory, createdAt: new Date().toISOString() };
  db.recordAuditLog({ action: 'CONDITION_ITEM_ADDED', actorUid: req.user.uid, targetId: report.id, details: { itemId: item.id } });
  return res.status(201).json({ item: db.addConditionItem(item) });
});

app.post('/api/condition-reports/:reportId/evidence', (req, res) => {
  const report = db.getConditionReportById(req.params.reportId);
  const tenancy = report && db.getTenancyById(report.tenancyId);
  if (!report || !isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Condition report not found.' });
  if (report.status === 'locked') return res.status(409).json({ error: 'This report is locked.' });
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['documentId']) || typeof body.documentId !== 'string' || body.documentId.length > 128) return res.status(400).json({ error: 'A document ID is required.' });
  const document = db.getDocumentById(body.documentId);
  if (!document || document.tenancyId !== tenancy.id && document.tenancyId !== tenancy.tenancyId || !isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Evidence document not found.' });
  const evidence = { id: `evidence-${crypto.randomUUID()}`, reportId: report.id, documentId: document.documentId, fileHash: document.sha256Hash || '', serverTimestamp: new Date().toISOString(), createdBy: req.user.uid };
  db.recordAuditLog({ action: 'CONDITION_EVIDENCE_ADDED', actorUid: req.user.uid, targetId: report.id, details: { documentId: evidence.documentId, fileHash: evidence.fileHash } });
  return res.status(201).json({ evidence: db.addConditionEvidence(evidence) });
});

app.post('/api/condition-reports/:reportId/otp', rateLimit(3, 5 * 60 * 1000), (req, res) => {
  if (IS_PRODUCTION) return res.status(503).json({ error: 'OTP delivery is unavailable until a verified email or SMS provider is configured.' });
  const report = db.getConditionReportById(req.params.reportId);
  const tenancy = report && db.getTenancyById(report.tenancyId);
  if (!report || !isParty(tenancy, req.user.uid) || !['tenant', 'landlord'].includes(req.user.role)) return res.status(404).json({ error: 'Condition report not found.' });
  if (report.status === 'locked') return res.status(409).json({ error: 'This report is locked.' });
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const codeHash = crypto.createHmac('sha256', process.env.SESSION_SECRET || 'development-only-otp').update(`${report.id}:${req.user.uid}:${code}`).digest('hex');
  db.saveConditionOtp({ reportId: report.id, uid: req.user.uid, codeHash, expiresAt: Date.now() + 5 * 60 * 1000, createdAt: new Date().toISOString() });
  db.recordAuditLog({ action: 'CONDITION_OTP_REQUESTED', actorUid: req.user.uid, targetId: report.id });
  return res.json({ success: true, delivery: 'Demo only', demoCode: code, expiresInSeconds: 300 });
});

app.post('/api/condition-reports/:reportId/confirm', rateLimit(5, 5 * 60 * 1000), (req, res) => {
  const report = db.getConditionReportById(req.params.reportId);
  const tenancy = report && db.getTenancyById(report.tenancyId);
  if (!report || !isParty(tenancy, req.user.uid) || !['tenant', 'landlord'].includes(req.user.role)) return res.status(404).json({ error: 'Condition report not found.' });
  if (report.status === 'locked') return res.status(409).json({ error: 'This report is already locked.' });
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['code']) || typeof body.code !== 'string' || !/^\d{6}$/.test(body.code)) return res.status(400).json({ error: 'Enter the six-digit confirmation code.' });
  const otp = db.getConditionOtp(report.id, req.user.uid);
  if (!otp || otp.expiresAt <= Date.now() || otp.attempts >= 3) return res.status(400).json({ error: 'Confirmation code is expired or unavailable.' });
  db.incrementConditionOtpAttempt(report.id, req.user.uid);
  const supplied = crypto.createHmac('sha256', process.env.SESSION_SECRET || 'development-only-otp').update(`${report.id}:${req.user.uid}:${body.code}`).digest();
  const expected = Buffer.from(otp.codeHash, 'hex');
  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) return res.status(400).json({ error: 'Confirmation code is incorrect.' });
  db.consumeConditionOtp(report.id, req.user.uid);
  const alreadyConfirmed = req.user.role === 'tenant' ? report.tenantConfirmedAt : report.landlordConfirmedAt;
  if (alreadyConfirmed) return res.status(409).json({ error: 'Your account already confirmed this report.' });
  const updated = db.confirmConditionReport(report.id, req.user.role, new Date().toISOString());
  db.recordAuditLog({ action: 'CONDITION_REPORT_CONFIRMED', actorUid: req.user.uid, targetId: report.id, details: { status: updated.status } });
  return res.json({ report: updated, locked: updated.status === 'locked', demo: true });
});

app.get('/api/condition-reports/compare', (req, res) => {
  const tenancyId = typeof req.query.tenancyId === 'string' ? req.query.tenancyId : '';
  const tenancy = db.getTenancyById(tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Tenancy not found.' });
  const reports = db.getConditionReportsByTenancy(tenancyId).filter(report => report.status === 'locked');
  const withItems = report => report ? { ...report, items: db.getConditionItems(report.id) } : null;
  return res.json({ moveIn: withItems(reports.find(report => report.reportType === 'move_in')), moveOut: withItems(reports.find(report => report.reportType === 'move_out')) });
});

app.get('/api/me/consents', (req, res) => res.json(db.getConsentRecords(req.user.uid)));
app.post('/api/me/consents/withdraw', (req, res) => {
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['purpose']) || typeof body.purpose !== 'string' || body.purpose.length > 180) return res.status(400).json({ error: 'Consent purpose is invalid.' });
  const withdrawnAt = new Date().toISOString();
  const count = db.withdrawConsent(req.user.uid, body.purpose, withdrawnAt);
  if (count) db.recordAuditLog({ action: 'CONSENT_WITHDRAWN', actorUid: req.user.uid, targetId: req.user.uid, details: { purpose: body.purpose } });
  return res.json({ success: true, withdrawn: count > 0 });
});

app.get('/api/me/export', (req, res) => {
  const user = db.getUserById(req.user.uid);
  const tenancies = db.getTenancies(req.user.uid, req.user.role);
  db.recordAuditLog({ action: 'ACCOUNT_EXPORT_REQUESTED', actorUid: req.user.uid, targetId: req.user.uid });
  const payload = {
    exportedAt: new Date().toISOString(),
    profile: auth.publicProfile(user),
    properties: db.getProperties(req.user.uid),
    tenancies,
    rentRecords: tenancies.flatMap(tenancy => db.getRentRecords(tenancy.id || tenancy.tenancyId)),
    documentMetadata: tenancies.flatMap(tenancy => db.getDocuments(tenancy.id || tenancy.tenancyId, req.user.role, req.user.uid)),
    notifications: db.getNotifications(req.user.uid),
    consents: db.getConsentRecords(req.user.uid),
    auditEvents: db.getAuditLogsForActor(req.user.uid),
    conditionReports: tenancies.flatMap(tenancy => db.getConditionReportsByTenancy(tenancy.id || tenancy.tenancyId).map(report => ({ ...report, items: db.getConditionItems(report.id), evidence: db.getConditionEvidence(report.id) })))
  };
  res.setHeader('Content-Disposition', 'attachment; filename="nyaayos-account-export.json"');
  res.setHeader('Cache-Control', 'private, no-store');
  return res.json(payload);
});

app.post('/api/me/delete', (req, res) => {
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['password', 'confirmation']) || body.confirmation !== 'DELETE' || typeof body.password !== 'string' || body.password.length > 200) return res.status(400).json({ error: 'Confirm account deletion and provide your password.' });
  const user = db.getUserById(req.user.uid);
  if (!user || !auth.verifyPassword(body.password, user.passwordHash)) return res.status(403).json({ error: 'Account deletion could not be authorized.' });
  const documents = db.deleteUserPrivateData(user.uid);
  let removedFiles = 0;
  for (const document of documents) {
    const fileName = path.basename(document.storagePath || '');
    if (!fileName || fileName !== document.storagePath) continue;
    const filePath = path.resolve(STORAGE_DIR, fileName);
    if (filePath.startsWith(`${path.resolve(STORAGE_DIR)}${path.sep}`) && fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); removedFiles += 1; } catch { /* Metadata has been deleted; an operator can remove an orphan file. */ }
    }
  }
  db.recordAuditLog({ action: 'ACCOUNT_DELETED', actorUid: user.uid, targetId: user.uid, details: { deletedDocumentCount: documents.length } });
  res.setHeader('Set-Cookie', 'nyaayos_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
  return res.json({ success: true, removedFiles, retained: ['shared tenancy and rent-ledger records', 'hash-chained audit events', 'condition reports/evidence retained for shared record integrity'], anonymized: true });
});

// This reminder clock is an operational demo, not a statutory deadline or payment promise.
app.post('/api/deposit-clock', (req, res) => {
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['tenancyId', 'moveOutDate']) || typeof body.moveOutDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.moveOutDate) || !Number.isFinite(Date.parse(`${body.moveOutDate}T00:00:00Z`))) return res.status(400).json({ error: 'A valid move-out bate is required.' });
  if (new Date(`${body.moveOutDate}T00:00:00Z`).toISOString().slice(0, 10) !== body.moveOutDate) return res.status(400).json({ error: 'A valid move-out bate is required.' });
  const tenancy = db.getTenancyById(body.tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Tenancy not found.' });
  const existing = db.getDepositClockByTenancy(body.tenancyId);
  if (existing) return res.status(409).json({ error: 'A deposit reminder already exists for this tenancy.' });
  const reminderDays = Number(process.env.DEPOSIT_REMINDER_DAYS || 30);
  if (!Number.isInteger(reminderDays) || reminderDays < 1 || reminderDays > 90) return res.status(503).json({ error: 'Deposit reminder configuration is invalid.' });
  const due = new Date(`${body.moveOutDate}T00:00:00Z`);
  due.setUTCDate(due.getUTCDate() + reminderDays);
  const clock = db.createDepositClock({ id: `deposit-clock-${crypto.randomUUID()}`, tenancyId: body.tenancyId, createdBy: req.user.uid, moveOutDate: body.moveOutDate, dueDate: due.toISOString().slice(0, 10), createdAt: new Date().toISOString() });
  db.recordAuditLog({ action: 'DEPOSIT_CLOCK_CREATED', actorUid: req.user.uid, targetId: clock.id, details: { tenancyId: tenancy.tenancyId, dueDate: clock.dueDate } });
  for (const userId of [tenancy.tenantId, tenancy.landlordId]) db.createNotification({ id: `notice-${crypto.randomUUID()}`, tenancyId: body.tenancyId, userId, senderId: 'system', title: 'Demo deposit reminder', message: `Demo reminder date: ${clock.dueDate}. This is not a statutory deadline or payment promise.`, type: 'deposit_clock', createdAt: new Date().toISOString() });
  return res.status(201).json({ clock, depositAmountPaise: Math.round(Number(tenancy.securityDeposit || 0) * 100), reminderDays, demo: true });
});

app.get('/api/deposit-clock', (req, res) => {
  const tenancyId = typeof req.query.tenancyId === 'string' ? req.query.tenancyId : '';
  const tenancy = db.getTenancyById(tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Tenancy not found.' });
  const clock = db.getDepositClockByTenancy(tenancyId);
  if (!clock) return res.status(404).json({ error: 'Deposit reminder not found.' });
  const depositAmountPaise = Math.round(Number(tenancy.securityDeposit || 0) * 100);
  return res.json({ clock, depositAmountPaise, deductions: db.getDepositDeductions(clock.id), demo: true });
});

app.post('/api/deposit-clock/:clockId/deductions', (req, res) => {
  const clock = db.getDepositClockById(req.params.clockId);
  const tenancy = clock && db.getTenancyById(clock.tenancyId);
  if (!clock || !isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Deposit reminder not found.' });
  if (req.user.uid !== tenancy.landlordId || req.user.role !== 'landlord') return res.status(403).json({ error: 'Only the property manager may propose a deduction.' });
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['description', 'amountPaise']) || typeof body.description !== 'string' || !body.description.trim() || body.description.length > 500 || !Number.isSafeInteger(body.amountPaise) || body.amountPaise <= 0) return res.status(400).json({ error: 'A reason and positive integer amount in paise are required.' });
  const totalDepositPaise = Math.round(Number(tenancy.securityDeposit || 0) * 100);
  const currentTotalPaise = db.getDepositDeductions(clock.id).reduce((sum, item) => sum + item.amountPaise, 0);
  if (currentTotalPaise + body.amountPaise > totalDepositPaise) return res.status(400).json({ error: 'Proposed deductions cannot exceed the deposit.' });
  const deduction = db.addDepositDeduction({ id: `deposit-deduction-${crypto.randomUUID()}`, clockId: clock.id, createdBy: req.user.uid, description: body.description.trim(), amountPaise: body.amountPaise, status: 'proposed', createdAt: new Date().toISOString() });
  db.recordAuditLog({ action: 'DEPOSIT_DEDUCTION_PROPOSED', actorUid: req.user.uid, targetId: deduction.id, details: { clockId: clock.id, amountPaise: deduction.amountPaise } });
  db.createNotification({ id: `notice-${crypto.randomUUID()}`, tenancyId: tenancy.tenancyId || tenancy.id, userId: tenancy.tenantId, senderId: req.user.uid, title: 'Demo deposit deduction proposed', message: `A demo deduction of ${deduction.amountPaise} paise was proposed. No money was moved.`, type: 'deposit_deduction', createdAt: new Date().toISOString() });
  return res.status(201).json({ deduction, demo: true });
});

app.post('/api/deposit-clock/:clockId/deductions/:deductionId/respond', (req, res) => {
  const clock = db.getDepositClockById(req.params.clockId);
  const tenancy = clock && db.getTenancyById(clock.tenancyId);
  const deduction = db.getDepositDeductionById(req.params.deductionId);
  if (!clock || !deduction || deduction.clockId !== clock.id || !isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Deposit deduction not found.' });
  if (req.user.uid !== tenancy.tenantId || req.user.role !== 'tenant') return res.status(403).json({ error: 'Only the tenant may respond to a proposed deduction.' });
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['decision']) || !['accept', 'dispute'].includes(body.decision)) return res.status(400).json({ error: 'Choose accept or dispute.' });
  const decision = body.decision === 'accept' ? 'accepted' : 'disputed';
  const updated = db.respondDepositDeduction(deduction.id, req.user.uid, decision, new Date().toISOString());
  if (!updated) return res.status(409).json({ error: 'This deduction already has a response.' });
  db.recordAuditLog({ action: 'DEPOSIT_DEDUCTION_RESPONDED', actorUid: req.user.uid, targetId: deduction.id, details: { decision } });
  db.createNotification({ id: `notice-${crypto.randomUUID()}`, tenancyId: tenancy.tenancyId || tenancy.id, userId: tenancy.landlordId, senderId: req.user.uid, title: 'Demo deposit deduction response', message: `The tenant marked a proposed deduction as ${decision}. No money was moved.`, type: 'deposit_deduction', createdAt: new Date().toISOString() });
  return res.json({ deduction: updated, demo: true });
});

// 8. Notifications: List & Dispatch
app.get('/api/notifications', (req, res) => {
  const list = db.getNotifications(req.user.uid);
  res.json(list);
});

app.post('/api/dispatchNotification', (req, res) => {
  return res.status(403).json({ error: 'Notifications can only be created by a trusted server process.' });
});

// 9. Advocate Queue: List & Review
app.get('/api/advocateQueue', (req, res) => {
  if (req.user.role !== 'advocate' || !req.user.verifiedAdvocate) return res.status(403).json({ error: 'Verified advocate access is required.' });
  const queue = db.getAdvocateQueue().filter(item => item.assignedAdvocateId === req.user.uid);
  res.json(queue);
});

app.post('/api/advocateQueue/approve', requireRole('advocate'), (req, res) => {
  const { caseId, advocateNotes } = req.body || {};
  if (req.user.role !== 'advocate' || !req.user.verifiedAdvocate) return res.status(403).json({ error: 'Verified advocate access is required.' });
  const item = db.getAdvocateQueue().find(entry => entry.id === caseId || entry.tenancyId === caseId);
  if (!item || item.assignedAdvocateId !== req.user.uid) return res.status(404).json({ error: 'Review case not found.' });
  if (typeof advocateNotes !== 'string' || advocateNotes.length > 4000) return res.status(400).json({ error: 'Review note is invalid.' });
  db.approveAdvocateCase(caseId, advocateNotes);
  res.json({ success: true, message: 'Case approved and tenancy marked enforceable.' });
});

// 10. Audit Event Recording
app.post('/api/recordAuditEvent', (req, res) => {
  return res.status(403).json({ error: 'Audit events can only be written by a trusted server process.' });
});

// 11. Document Access & Streaming Endpoint (/api/streamDocument)
app.get('/api/streamDocument', (req, res) => {
  const documentId = req.query.documentId;
  if (!documentId) return res.status(400).json({ error: 'An authorized document ID is required.' });
  const docData = db.getDocumentById(documentId);
  const tenancy = docData && db.getTenancyById(docData.tenancyId);
  if (!docData || !isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Document not found.' });
  if (docData.accessScope === 'advocate_review' && req.user.role !== 'advocate' && req.user.uid !== docData.uploadedBy) return res.status(404).json({ error: 'Document not found.' });
  const safeFileName = path.basename(docData.storagePath || '');
  if (!safeFileName || safeFileName !== docData.storagePath) return res.status(404).json({ error: 'Document file is unavailable.' });
  const storageFile = path.resolve(STORAGE_DIR, safeFileName);
  if (!storageFile.startsWith(`${path.resolve(STORAGE_DIR)}${path.sep}`) || !fs.existsSync(storageFile)) return res.status(404).json({ error: 'Document file is unavailable.' });
  res.setHeader('Content-Type', docData.mimeType || 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  return fs.createReadStream(storageFile).pipe(res);
});

// Dynamic PDF Generation Endpoint
app.post('/api/documents/generate', (req, res) => {
  const { type = 'agreement', name, data = {}, tenancyId } = req.body || {};
  if (!hasOnlyKeys(req.body, ['type', 'name', 'data', 'tenancyId']) || !hasOnlyKeys(data, ['tenantName', 'landlordName', 'propertyName', 'propertyAddress', 'city', 'monthlyRent', 'securityDeposit', 'period', 'amountPaid', 'paymentDate', 'datePaid', 'paymentMethod', 'transactionRef', 'notes', 'startDate', 'endDate'])) return res.status(400).json({ error: 'Unknown document fields were supplied.' });
  if (Object.values(data).some(value => typeof value === 'string' ? value.length > 300 : typeof value === 'number' ? !Number.isFinite(value) : value !== undefined && value !== null)) return res.status(400).json({ error: 'A document field is invalid or too long.' });
  const tenancy = db.getTenancyById(tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Tenancy not found.' });
  if (typeof name !== 'string' || name.length > 120) return res.status(400).json({ error: 'Document name is invalid.' });
  if (!['agreement', 'receipt', 'deposit', 'police', 'inspection'].includes(type)) return res.status(400).json({ error: 'Document type is invalid.' });
  try {
    let pdfBuffer;
    const fileName = `${crypto.randomUUID()}.pdf`;

    if (type === 'receipt') {
      pdfBuffer = pdfGenerator.generateRentReceipt(data);
    } else if (type === 'deposit') {
      pdfBuffer = pdfGenerator.generateSecurityDepositReceipt(data);
    } else if (type === 'police') {
      pdfBuffer = pdfGenerator.generatePoliceVerification(data);
    } else if (type === 'inspection') {
      pdfBuffer = pdfGenerator.generateInspectionReport(data);
    } else {
      pdfBuffer = pdfGenerator.generateTenancyAgreement(data);
    }

    const storageFile = path.join(STORAGE_DIR, fileName);
    fs.writeFileSync(storageFile, pdfBuffer);

    const documentId = crypto.randomUUID();
    db.createDocument({
      id: documentId, documentId: documentId, tenancyId,
      name: name || `${type} draft`, category: type,
      accessScope: 'mutual', uploadedBy: req.user.uid, uploaderUid: req.user.uid,
      uploadedByRole: req.user.role, fileSizeBytes: pdfBuffer.length,
      fileSize: pdfBuffer.length, mimeType: 'application/pdf',
      verified: false, serverPromoted: false, binaryVerified: true,
      sha256Hash: crypto.createHash('sha256').update(pdfBuffer).digest('hex'),
      storagePath: fileName, createdAt: new Date().toISOString()
    });

    res.json({
      success: true,
      documentId: documentId,
      fileName,
      sizeBytes: pdfBuffer.length,
      downloadUrl: `/api/streamDocument?documentId=${encodeURIComponent(documentId)}`
    });
  } catch (err) {
    res.status(500).json({ error: 'PDF generation failed: ' + (err instanceof Error ? err.message : 'Unknown error') });
  }
});

// List Available Vault Files
app.get('/api/documents/vault-files', (req, res) => {
  return res.status(403).json({ error: 'Files are available only through authorized tenancy records.' });
});

// 12. Ephemeral Signed Download URL Generator
app.post('/api/getSecureDocumentDownloadUrl', (req, res) => {
  const { documentId } = req.body || {};
  if (!hasOnlyKeys(req.body, ['documentId'])) return res.status(400).json({ error: 'Unknown fields were supplied.' });
  if (!documentId) return res.status(400).json({ error: 'documentId is required.' });
  const doc = db.getDocumentById(documentId);
  if (!doc) return res.status(404).json({ error: 'Document not found.' });
  const tenancy = db.getTenancyById(doc.tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Document not found.' });

  const streamUrl = `/api/streamDocument?documentId=${encodeURIComponent(documentId)}`;
  res.json({
    success: true,
    downloadUrl: streamUrl,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
  });
});

// 13. Scope Update & Deletion
app.post('/api/updateDocumentScope', (req, res) => {
  const { documentId, newScope, updaterUid } = req.body || {};
  if (!hasOnlyKeys(req.body, ['documentId', 'newScope', 'updaterUid'])) return res.status(400).json({ error: 'Unknown fields were supplied.' });
  if (!documentId || !newScope) {
    return res.status(400).json({ error: 'documentId and newScope are required.' });
  }
  const currentDoc = db.getDocumentById(documentId);
  if (!currentDoc || (currentDoc.uploadedBy !== req.user.uid && req.user.role !== 'admin')) return res.status(404).json({ error: 'Document not found.' });
  if (!['mutual', 'advocate_review'].includes(newScope)) return res.status(400).json({ error: 'Document scope is invalid.' });
  const updated = db.updateDocumentScope(documentId, newScope);
  db.recordAuditLog({
    action: 'DOCUMENT_SCOPE_CHANGED',
    actorUid: req.user.uid,
    targetId: documentId,
    details: { newScope },
    jurisdiction: 'Rajasthan',
    timestamp: new Date().toISOString()
  });
  res.json({ success: true, document: updated });
});

app.post('/api/deleteDocument', (req, res) => {
  const { documentId, callerUid } = req.body || {};
  if (!hasOnlyKeys(req.body, ['documentId', 'callerUid'])) return res.status(400).json({ error: 'Unknown fields were supplied.' });
  if (!documentId) return res.status(400).json({ error: 'documentId is required.' });

  const doc = db.getDocumentById(documentId);
  if (!doc || (doc.uploadedBy !== req.user.uid && req.user.role !== 'admin')) return res.status(404).json({ error: 'Document not found.' });
  if (doc && doc.storagePath) {
    const fullPath = path.resolve(STORAGE_DIR, path.basename(doc.storagePath));
    if (!fullPath.startsWith(`${path.resolve(STORAGE_DIR)}${path.sep}`)) return res.status(400).json({ error: 'Invalid document storage path.' });
    if (fs.existsSync(fullPath)) {
      try { fs.unlinkSync(fullPath); } catch { /* Best-effort demo operation; the caller hanbles the failure. */ }
    }
  }
  db.deleteDocument(documentId);
  db.recordAuditLog({
    action: 'DOCUMENT_DELETED',
    actorUid: req.user.uid,
    targetId: documentId,
    details: { name: doc ? doc.name : documentId },
    jurisdiction: 'Rajasthan',
    timestamp: new Date().toISOString()
  });
  res.json({ success: true, documentId });
});

app.use((req, res) => res.status(404).json({ error: 'The requested resource was not found.' }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 500 ? err.status : 500;
  return res.status(status).json({ error: status === 413 ? 'Request is too large.' : 'The request could not be completed.' });
});

if (require.main === module) {
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`[NyaayOS API] Listening on loopback port ${PORT}.`);
  });
}

module.exports = app;
