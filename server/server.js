const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const auth = require('./auth');
const ociObjectStorage = require('./ociObjectStorage');

const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const STORAGE_DIR = process.env.STORAGE_DIR || path.join(__dirname, 'storage');
const PUBLIC_DIR = process.env.PUBLIC_DIR || path.resolve(process.cwd(), 'dist');
const minimumNode = [22, 13, 0];
const runningNode = process.versions.node.split('.').map(Number);
if (runningNode[0] < minimumNode[0] || (runningNode[0] === minimumNode[0] && runningNode[1] < minimumNode[1])) {
  throw new Error('NyaayOS requires Node.js 22.13.0 or newer for supported node:sqlite behavior.');
}
if (IS_PRODUCTION && process.env.COOKIE_SECURE !== '1') throw new Error('Production requires COOKIE_SECURE=1.');
if (IS_PRODUCTION && (!process.env.APP_ORIGIN || !/^https:\/\//i.test(process.env.APP_ORIGIN))) throw new Error('Production requires an HTTPS APP_ORIGIN.');
if (IS_PRODUCTION && !auth.isConfigured()) throw new Error('Production requires a SESSION_SECRET of at least 32 bytes.');
if (IS_PRODUCTION && process.env.SEED_DEMO === '1') throw new Error('SEED_DEMO is forbidden when NODE_ENV=production.');
if (IS_PRODUCTION && (!process.env.DATA_DIR || !process.env.STORAGE_DIR || !process.env.PUBLIC_DIR)) throw new Error('Production requires explicit DATA_DIR, STORAGE_DIR, and PUBLIC_DIR paths.');
if (IS_PRODUCTION && [DATA_DIR, STORAGE_DIR, PUBLIC_DIR].some(directory => !path.isAbsolute(directory))) throw new Error('Production DATA_DIR, STORAGE_DIR, and PUBLIC_DIR must be absolute paths.');
if (IS_PRODUCTION) {
  const isInside = (child, parent) => child === parent || child.startsWith(`${parent}${path.sep}`);
  if (isInside(path.resolve(STORAGE_DIR), path.resolve(PUBLIC_DIR)) || isInside(path.resolve(DATA_DIR), path.resolve(PUBLIC_DIR))) throw new Error('Production DATA_DIR and STORAGE_DIR must be outside PUBLIC_DIR.');
}
const db = require('./db');
const app = express();
app.disable('x-powered-by');
const PORT = Number(process.env.PORT || 5000);
const DUMMY_PASSWORD_HASH = auth.hashPassword(crypto.randomBytes(32).toString('base64url'));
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
  return Boolean(tenancy && (tenancy.tenantId === uid || tenancy.landlordId === uid));
}

function isAssignedVerifiedAdvocate(tenancy, user) {
  return Boolean(tenancy && user?.role === 'advocate' && user.verifiedAdvocate && tenancy.assignedAdvocateId === user.uid);
}

function isCaseViewer(tenancy, user) {
  return Boolean(tenancy && user && (isParty(tenancy, user.uid) || isAssignedVerifiedAdvocate(tenancy, user)));
}

function canReadDocument(document, tenancy, user) {
  if (!document || !tenancy || !user) return false;
  if (document.uploadedBy === user.uid || document.uploaderUid === user.uid) return true;
  if (document.accessScope === 'mutual') return isParty(tenancy, user.uid);
  if (document.accessScope === 'advocate_review') return isAssignedVerifiedAdvocate(tenancy, user);
  return false;
}

function hasOnlyKeys(value, allowed) {
  return value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).every(key => allowed.includes(key));
}

function textFieldsWithin(value, limits) {
  return Object.entries(limits).every(([key, max]) => value[key] === undefined || value[key] === null || (typeof value[key] === 'string' && value[key].length <= max));
}

function rentRecordApiView(record) {
  const view = { ...record, amountPaise: Number.isSafeInteger(record.amountPaise) ? record.amountPaise : 0 };
  delete view.amount;
  delete view.amountPaid;
  return view;
}

function tenancyApiView(tenancy) {
  const view = {
    ...tenancy,
    monthlyRentPaise: Number.isSafeInteger(tenancy.monthlyRentPaise) ? tenancy.monthlyRentPaise : 0,
    securityDepositPaise: Number.isSafeInteger(tenancy.securityDepositPaise) ? tenancy.securityDepositPaise : 0,
    maintenanceChargesPaise: Number.isSafeInteger(tenancy.maintenanceChargesPaise) ? tenancy.maintenanceChargesPaise : 0
  };
  delete view.monthlyRent;
  delete view.securityDeposit;
  delete view.maintenanceCharges;
  return view;
}

function propertyApiView(property) {
  const view = {
    ...property,
    monthlyRentPaise: Number.isSafeInteger(property.monthlyRentPaise) ? property.monthlyRentPaise : 0,
    securityDepositPaise: Number.isSafeInteger(property.securityDepositPaise) ? property.securityDepositPaise : 0
  };
  delete view.monthlyRent;
  delete view.securityDeposit;
  return view;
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

// Public Waitlist Notification Subscription for Upcoming NyaayOS Modules
app.post('/api/waitlist-notify', rateLimit(15, 15 * 60 * 1000), (req, res) => {
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['moduleId', 'moduleTitle', 'email'])) {
    return res.status(400).json({ error: 'Unknown fields are not accepted.' });
  }
  const moduleId = typeof body.moduleId === 'string' ? body.moduleId.trim() : '';
  const moduleTitle = typeof body.moduleTitle === 'string' ? body.moduleTitle.trim().slice(0, 120) : moduleId;
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!moduleId || moduleId.length > 64 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ error: 'Please provide a valid email address and module.' });
  }
  const entry = db.addWaitlistNotification({ moduleId, moduleTitle, email });
  db.recordAuditLog({
    action: 'WAITLIST_NOTIFICATION_SET',
    actorUid: 'public-visitor',
    targetId: moduleId,
    details: { moduleId, moduleTitle }
  });
  return res.status(201).json({ success: true, subscription: { id: entry.id, moduleId: entry.moduleId, createdAt: entry.createdAt } });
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
  if (process.env.NODE_ENV === 'production' && (
    process.env.USER_DATA_COLLECTION_ENABLED !== '1' ||
    !process.env.POLICY_VERSION ||
    !process.env.GRIEVANCE_OFFICER_EMAIL
  )) {
    return res.status(503).json({ error: 'Registration is not open until launch, privacy, and grievance-contact gates are approved.' });
  }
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
  if (!['tenant', 'landlord', 'agent', 'dispute_victim'].includes(requestedRole)) return res.status(400).json({ error: 'New accounts cannot request advocate or admin access.' });
  if (!auth.isConfigured()) return res.status(503).json({ error: 'Authentication is not configured on this server.' });
  if (db.getUserByEmail(email)) return res.status(409).json({ error: 'Unable to create an account with those details.' });
  const user = {
    uid: crypto.randomUUID(), displayName: name, email, phone,
    passwordHash: auth.hashPassword(password), role: 'tenant',
    agentStatus: requestedRole === 'landlord' || requestedRole === 'agent' ? 'pending' : 'none',
    verifiedAdvocate: false, jurisdiction: 'Rajasthan', createdAt: new Date().toISOString()
  };
  db.createUser(user);
  db.recordConsent({ uid: user.uid, purpose: 'account', policyVersion: process.env.POLICY_VERSION || 'draft-2026-11-28', acceptedAt: new Date().toISOString() });
  db.recordAuditLog({ action: 'CONSENT_ACCEPTED', actorUid: user.uid, targetId: user.uid, details: { purpose: 'account', policyVersion: process.env.POLICY_VERSION || 'draft-2026-11-28' } });
  db.recordAuditLog({ action: 'USER_REGISTERED', actorUid: user.uid, targetId: user.uid, details: { role: 'tenant', requestedRole, agentStatus: user.agentStatus }, jurisdiction: 'Rajasthan' });
  setSessionCookie(res, user);
  return res.status(201).json({ success: true, profile: auth.publicProfile(user) });
});

// Identity claims sent by a browser are not proof of Google authentication.
app.post('/api/auth/google', rateLimit(10, 15 * 60 * 1000), (req, res) => {
  return res.status(503).json({ error: 'Google sign-in requires the OAuth 2.0 authorization code flow.' });
});

// Google OAuth 2.0 Authorization Code Flow
function getGoogleOAuthConfig(req) {
  const clientId = process.env.GOOGLE_CLIENT_ID || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
  const host = req.get('host') || '';
  const redirectUri = host.startsWith('localhost:')
    ? `http://${host}/api/auth/google/callback`
    : (process.env.GOOGLE_REDIRECT_URI || '');
  return { clientId, clientSecret, redirectUri, enabled: Boolean(clientId && clientSecret && redirectUri) };
}

app.get('/api/auth/google', rateLimit(15, 15 * 60 * 1000), (req, res) => {
  const cfg = getGoogleOAuthConfig(req);
  if (!cfg.enabled) {
    return res.redirect('/?google_auth_error=' + encodeURIComponent('Google OAuth is not configured on this server.'));
  }
  const requestedRole = typeof req.query.role === 'string' && ['tenant', 'landlord', 'advocate', 'dispute_victim'].includes(req.query.role)
    ? req.query.role
    : 'tenant';
  const state = crypto.randomBytes(24).toString('base64url');
  const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : '';
  res.setHeader('Set-Cookie', [
    `nyaayos_google_state=${state}; HttpOnly; SameSite=Lax; Path=/api/auth/google; Max-Age=600${secure}`,
    `nyaayos_oauth_role=${requestedRole}; HttpOnly; SameSite=Lax; Path=/api/auth/google; Max-Age=600${secure}`
  ]);
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    prompt: 'select_account',
    state
  });
  return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

app.get('/api/auth/google/callback', rateLimit(15, 15 * 60 * 1000), async (req, res) => {
  const cfg = getGoogleOAuthConfig(req);
  if (!cfg.enabled || !auth.isConfigured()) {
    return res.redirect('/?google_auth_error=' + encodeURIComponent('Google OAuth is not configured on this server.'));
  }
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const cookies = Object.fromEntries((req.headers.cookie || '').split(';').map(part => part.trim().split(/=(.*)/s, 2)).filter(parts => parts.length === 2));
  const expectedState = cookies.nyaayos_google_state || '';

  if (!code || !state || !expectedState || state.length !== expectedState.length || !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(expectedState))) {
    return res.redirect('/?google_auth_error=' + encodeURIComponent('Invalid or expired Google authentication state. Please try again.'));
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: cfg.redirectUri,
        grant_type: 'authorization_code'
      }).toString()
    });
    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData.access_token) {
      return res.redirect('/?google_auth_error=' + encodeURIComponent('Google OAuth token exchange failed.'));
    }

    const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    const userInfo = await userInfoRes.json().catch(() => ({}));
    const email = typeof userInfo.email === 'string' ? userInfo.email.trim().toLowerCase() : '';
    if (!email || userInfo.email_verified === false) {
      return res.redirect('/?google_auth_error=' + encodeURIComponent('Google account must have a verified email address.'));
    }

    const intent = ['tenant', 'landlord', 'advocate', 'dispute_victim'].includes(cookies.nyaayos_oauth_role)
      ? cookies.nyaayos_oauth_role
      : 'tenant';
    const mappedRole = intent === 'dispute_victim' ? 'tenant' : intent;

    let user = db.getUserByEmail(email);
    if (!user) {
      const displayName = (userInfo.name || email.split('@')[0]).slice(0, 120);
      user = db.createUser({
        uid: `google-${crypto.randomUUID()}`,
        displayName,
        email,
        passwordHash: auth.hashPassword(crypto.randomBytes(32).toString('base64url')),
        phone: '',
        role: mappedRole,
        agentStatus: mappedRole === 'landlord' ? 'pending' : 'none',
        verifiedAdvocate: 0,
        jurisdiction: 'Rajasthan',
        createdAt: new Date().toISOString()
      });
    } else if (cookies.nyaayos_oauth_role && user.role !== 'admin') {
      user = db.setUserOnboardingRole(user.uid, mappedRole) || user;
    }

    db.recordAuditLog({ action: 'USER_GOOGLE_OIDC_LOGIN', actorUid: user.uid, targetId: user.uid, details: { provider: 'google', role: user.role, intent }, jurisdiction: 'Rajasthan' });
    const sessionToken = auth.signSession(user);
    const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : '';
    res.setHeader('Set-Cookie', [
      `nyaayos_google_state=; HttpOnly; SameSite=Lax; Path=/api/auth/google; Max-Age=0${secure}`,
      `nyaayos_oauth_role=; HttpOnly; SameSite=Lax; Path=/api/auth/google; Max-Age=0${secure}`,
      `nyaayos_session=${sessionToken}; HttpOnly; SameSite=Strict; Path=/; Max-Age=1800${secure}`
    ]);
    return res.redirect(`/?google_auth=success&intent=${encodeURIComponent(intent)}`);
  } catch {
    return res.redirect('/?google_auth_error=' + encodeURIComponent('Unable to complete Google sign-in.'));
  }
});

// Oracle Cloud IAM (OCI Identity Domain) OIDC Authentication
function getOracleOidcConfig() {
  const domain = (process.env.ORACLE_IAM_DOMAIN || '').replace(/\/+$/, '');
  const clientId = process.env.ORACLE_IAM_CLIENT_ID || '';
  const clientSecret = process.env.ORACLE_IAM_CLIENT_SECRET || '';
  const redirectUri = process.env.ORACLE_IAM_REDIRECT_URI || '';
  return { domain, clientId, clientSecret, redirectUri, enabled: Boolean(domain && clientId && clientSecret && redirectUri) };
}

app.get('/api/auth/oracle', rateLimit(15, 15 * 60 * 1000), (req, res) => {
  const cfg = getOracleOidcConfig();
  if (!cfg.enabled) {
    return res.redirect('/?oracle_auth_error=' + encodeURIComponent('Oracle Cloud IAM OIDC is not configured on this server.'));
  }
  const state = crypto.randomBytes(24).toString('base64url');
  const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `nyaayos_oidc_state=${state}; HttpOnly; SameSite=Lax; Path=/api/auth/oracle; Max-Age=600${secure}`);
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    response_type: 'code',
    redirect_uri: cfg.redirectUri,
    scope: 'openid email profile',
    state
  });
  return res.redirect(`${cfg.domain}/oauth2/v1/authorize?${params.toString()}`);
});

app.get('/api/auth/oracle/callback', rateLimit(15, 15 * 60 * 1000), async (req, res) => {
  const cfg = getOracleOidcConfig();
  if (!cfg.enabled || !auth.isConfigured()) {
    return res.redirect('/?oracle_auth_error=' + encodeURIComponent('Oracle Cloud IAM authentication is not configured.'));
  }
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const cookies = Object.fromEntries((req.headers.cookie || '').split(';').map(part => part.trim().split(/=(.*)/s, 2)).filter(parts => parts.length === 2));
  const expectedState = cookies.nyaayos_oidc_state || '';

  if (!code || !state || !expectedState || state.length !== expectedState.length || !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(expectedState))) {
    return res.redirect('/?oracle_auth_error=' + encodeURIComponent('Invalid or expired Oracle authentication state. Please try again.'));
  }

  try {
    const basicAuth = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString('base64');
    const tokenRes = await fetch(`${cfg.domain}/oauth2/v1/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: cfg.redirectUri
      }).toString()
    });
    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData.access_token) {
      return res.redirect('/?oracle_auth_error=' + encodeURIComponent('Oracle IAM token exchange failed.'));
    }

    const userInfoRes = await fetch(`${cfg.domain}/oauth2/v1/userinfo`, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    const userInfo = await userInfoRes.json().catch(() => ({}));
    const email = typeof userInfo.email === 'string' ? userInfo.email.trim().toLowerCase() : (typeof userInfo.sub === 'string' && userInfo.sub.includes('@') ? userInfo.sub.trim().toLowerCase() : '');
    if (!email) {
      return res.redirect('/?oracle_auth_error=' + encodeURIComponent('Oracle IAM profile did not include an email address.'));
    }

    let user = db.getUserByEmail(email);
    if (!user) {
      const displayName = (userInfo.name || userInfo.preferred_username || email.split('@')[0]).slice(0, 120);
      user = db.createUser({
        uid: `oci-${crypto.randomUUID()}`,
        displayName,
        email,
        passwordHash: auth.hashPassword(crypto.randomBytes(32).toString('base64url')),
        phone: '',
        role: 'tenant',
        agentStatus: 'none',
        verifiedAdvocate: 0,
        jurisdiction: 'Rajasthan',
        createdAt: new Date().toISOString()
      });
    }

    db.recordAuditLog({ action: 'USER_ORACLE_OIDC_LOGIN', actorUid: user.uid, targetId: user.uid, details: { provider: 'oci-iam', role: user.role }, jurisdiction: 'Rajasthan' });
    const sessionToken = auth.signSession(user);
    const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : '';
    res.setHeader('Set-Cookie', [
      `nyaayos_oidc_state=; HttpOnly; SameSite=Lax; Path=/api/auth/oracle; Max-Age=0${secure}`,
      `nyaayos_session=${sessionToken}; HttpOnly; SameSite=Strict; Path=/; Max-Age=1800${secure}`
    ]);
    return res.redirect('/?oracle_auth=success');
  } catch {
    return res.redirect('/?oracle_auth_error=' + encodeURIComponent('Unable to complete Oracle Cloud IAM sign-in.'));
  }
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
  if (req.user.role === 'advocate' && !req.user.verifiedAdvocate) return res.status(403).json({ error: 'A verified advocate account is required.' });
  const list = db.getTenancies(req.user.uid, req.user.role);
  if (req.user.role !== 'advocate') return res.json(list.map(tenancyApiView));
  return res.json(list.map(tenancy => tenancy.assignedAdvocateId === req.user.uid ? tenancyApiView(tenancy) : {
    id: tenancy.id,
    tenancyId: tenancy.tenancyId,
    type: 'tenancy',
    city: tenancy.city,
    status: tenancy.status
  }));
});

app.post('/api/tenancies', requireRole('landlord'), (req, res) => {
  const tenancyData = req.body || {};
  if (req.user.agentStatus !== 'approved') return res.status(403).json({ error: 'A manager account approved by an administrator is required to create a tenancy.' });
  const allowed = ['propertyId', 'tenantEmail', 'monthlyRentPaise', 'securityDepositPaise', 'depositMonths', 'tenancyPeriodMonths', 'startDate', 'endDate', 'noticePeriodDays', 'maintenanceChargesPaise', 'electricityMeterNo', 'waterMeterNo'];
  if (!hasOnlyKeys(tenancyData, allowed)) return res.status(400).json({ error: 'Unknown or protected tenancy fields were supplied.' });
  if (!textFieldsWithin(tenancyData, { propertyId: 128, tenantEmail: 254, startDate: 32, endDate: 32, electricityMeterNo: 80, waterMeterNo: 80 })) return res.status(400).json({ error: 'A tenancy text field is too long or invalid.' });
  if (typeof tenancyData.propertyId !== 'string' || !tenancyData.propertyId || typeof tenancyData.tenantEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tenancyData.tenantEmail)) return res.status(400).json({ error: 'Select an owned property and enter the registered tenant account email.' });
  const property = db.getProperties(req.user.uid).find(item => item.id === tenancyData.propertyId || item.propertyId === tenancyData.propertyId);
  if (!property) return res.status(404).json({ error: 'Property not found for this approved manager.' });
  if (property.activeTenancyId) return res.status(409).json({ error: 'This property already has a tenancy draft or active tenancy linked.' });
  const tenant = db.getUserByEmail(tenancyData.tenantEmail);
  if (!tenant || tenant.role !== 'tenant') return res.status(400).json({ error: 'The tenant must first register an account using this email. No invitation email is sent.' });
  if (tenant.uid === req.user.uid) return res.status(400).json({ error: 'A manager cannot invite their own account as the tenant.' });
  const rentPaise = tenancyData.monthlyRentPaise;
  const depositPaise = tenancyData.securityDepositPaise;
  const maintenancePaise = tenancyData.maintenanceChargesPaise ?? 0;
  if (!Number.isSafeInteger(rentPaise) || rentPaise <= 0 || rentPaise >= 1000000000 || !Number.isSafeInteger(depositPaise) || depositPaise < 0 || depositPaise >= 10000000000 || !Number.isSafeInteger(maintenancePaise) || maintenancePaise < 0 || maintenancePaise >= 1000000000) return res.status(400).json({ error: 'Rent, deposit, or maintenance amount must be integer paise in the allowed range.' });
  const tenancyRef = `tenancy-${crypto.randomUUID()}`;
  const newTenancy = {
    id: tenancyRef,
    tenancyId: tenancyRef,
    propertyId: property.propertyId || property.id,
    landlordId: req.user.uid,
    tenantId: tenant.uid,
    assignedAdvocateId: null,
    propertyName: property.name,
    propertyAddress: property.address,
    city: property.city,
    state: property.state || 'Rajasthan',
    tenantName: tenant.displayName,
    tenantEmail: tenant.email,
    tenantPhone: tenant.phone || '',
    landlordName: req.user.displayName,
    landlordEmail: req.user.email,
    monthlyRentPaise: rentPaise,
    securityDepositPaise: depositPaise,
    maintenanceChargesPaise: maintenancePaise,
    depositMonths: Number(tenancyData.depositMonths) || 1,
    tenancyPeriodMonths: Number(tenancyData.tenancyPeriodMonths) || 11,
    startDate: tenancyData.startDate || '',
    endDate: tenancyData.endDate || '',
    noticePeriodDays: Number(tenancyData.noticePeriodDays) || 30,
    electricityMeterNo: tenancyData.electricityMeterNo || '',
    waterMeterNo: tenancyData.waterMeterNo || '',
    agreementStatus: 'Awaiting tenant confirmation',
    status: 'awaiting_tenant',
    paymentStatus: 'none',
    registeredUnderAct: 'Rajasthan Rent Control Act, 2001 (Section 22)',
    createdAt: new Date().toISOString()
  };

  const created = db.createTenancy(newTenancy);
  db.updatePropertyTenancy(property.id, tenancyRef, 'Awaiting tenant confirmation', tenant.displayName);

  db.recordAuditLog({
    action: 'TENANCY_CREATED',
    actorUid: req.user.uid,
    targetId: newTenancy.id,
    details: { propertyName: newTenancy.propertyName, monthlyRentPaise: newTenancy.monthlyRentPaise, tenantUid: tenant.uid },
    jurisdiction: 'Rajasthan',
    timestamp: new Date().toISOString()
  });

  db.createNotification({ id: `notice-${crypto.randomUUID()}`, tenancyId: tenancyRef, userId: tenant.uid, senderId: req.user.uid, title: 'Tenancy draft needs your review', message: 'An approved property manager created a tenancy draft for your account. Review the details before confirming. No email was sent.', type: 'tenancy_invitation', createdAt: new Date().toISOString() });
  res.status(201).json({ success: true, tenancy: tenancyApiView(created), invitation: { delivery: 'in_app', emailSent: false } });
});

app.post('/api/tenancies/:tenancyId/accept', requireRole('tenant'), (req, res) => {
  if (!hasOnlyKeys(req.body || {}, [])) return res.status(400).json({ error: 'No request fields are accepted.' });
  const tenancy = db.getTenancyById(req.params.tenancyId);
  if (!tenancy || tenancy.tenantId !== req.user.uid) return res.status(404).json({ error: 'Tenancy invitation not found.' });
  if (tenancy.status !== 'awaiting_tenant') return res.status(409).json({ error: 'This tenancy is not awaiting tenant confirmation.' });
  const updated = db.updateTenancyStatus(tenancy.id, 'pending_review', 'Tenant confirmed draft; pending review');
  db.updatePropertyTenancy(tenancy.propertyId, tenancy.tenancyId || tenancy.id, 'Occupied', tenancy.tenantName);
  db.recordAuditLog({ action: 'TENANCY_INVITATION_ACCEPTED', actorUid: req.user.uid, targetId: tenancy.id, details: { landlordUid: tenancy.landlordId } });
  db.createNotification({ id: `notice-${crypto.randomUUID()}`, tenancyId: tenancy.tenancyId || tenancy.id, userId: tenancy.landlordId, senderId: req.user.uid, title: 'Tenant confirmed tenancy draft', message: 'The tenant confirmed the draft details. This does not create a signed agreement.', type: 'tenancy_invitation_accepted', createdAt: new Date().toISOString() });
  return res.json({ success: true, tenancy: tenancyApiView(updated) });
});

app.get('/api/admin/users', requireRole('admin'), (req, res) => {
  const users = db.getUsers().map(user => ({ uid: user.uid, displayName: user.displayName, email: user.email, role: user.role, agentStatus: user.agentStatus || 'none', createdAt: user.createdAt }));
  return res.json(users);
});

app.get('/api/admin/manager-requests', requireRole('admin'), (req, res) => res.json(db.getPendingManagerRequests()));

app.post('/api/admin/manager-requests/:uid/decision', requireRole('admin'), rateLimit(20, 60_000), (req, res) => {
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['decision']) || !['approve', 'reject'].includes(body.decision)) return res.status(400).json({ error: 'Choose approve or reject.' });
  const user = db.resolveManagerRequest(req.params.uid, body.decision === 'approve', req.user.uid);
  if (!user) return res.status(404).json({ error: 'A pending manager role request was not found.' });
  return res.json({ success: true, user, reauthenticationRequired: body.decision === 'approve' });
});

app.get('/api/admin/audit', requireRole('admin'), (req, res) => res.json({ integrity: db.verifyAuditLogChain(), events: db.getRecentAuditLogs(50) }));
app.get('/api/admin/database', requireRole('admin'), (req, res) => res.json(db.getDatabaseOverview()));

// 5. Properties: List, Available Marketplace & Create
const AVAILABLE_RAJASTHAN_LISTINGS = [
  {
    id: 'avail-jaipur-cscheme-402',
    name: 'Flat 402, Royal Palms',
    address: 'Ashok Marg, C-Scheme',
    city: 'Jaipur',
    pincode: '302001',
    propertyType: '2 BHK Apartment',
    monthlyRentPaise: 2400000,
    securityDepositPaise: 2400000,
    depositRule: '1 Month (Sec 22F Rajasthan Act)',
    highlights: ['Schedule-D Ready', 'Move-In Condition Report', 'UPI Rent Ledger'],
    landlordName: 'Ramesh Chandra Mehta'
  },
  {
    id: 'avail-jaipur-mansarovar-108',
    name: '108, Emerald Residency',
    address: 'Sector 7, Mansarovar',
    city: 'Jaipur',
    pincode: '302020',
    propertyType: '2 BHK Furnished Flat',
    monthlyRentPaise: 1850000,
    securityDepositPaise: 1850000,
    depositRule: '1 Month (Sec 22F Rajasthan Act)',
    highlights: ['Student & Family Friendly', 'Verified Owner', '30-Day Deposit Clock'],
    landlordName: 'Sunita Rathore'
  },
  {
    id: 'avail-udaipur-saheli-204',
    name: 'Unit 204, Lakeview Terrace',
    address: 'Saheli Nagar',
    city: 'Udaipur',
    pincode: '313001',
    propertyType: '1 BHK Studio',
    monthlyRentPaise: 1400000,
    securityDepositPaise: 1400000,
    depositRule: '1 Month (Sec 22F Rajasthan Act)',
    highlights: ['Zero Brokerage', 'Escrow Status Tracking', 'Digital Handover'],
    landlordName: 'Vikram Singhania'
  },
  {
    id: 'avail-jodhpur-sardarpura-12',
    name: 'House 12, Marwar Enclave',
    address: 'B Road, Sardarpura',
    city: 'Jodhpur',
    pincode: '342003',
    propertyType: '3 BHK Independent Floor',
    monthlyRentPaise: 2800000,
    securityDepositPaise: 2800000,
    depositRule: '1 Month (Sec 22F Rajasthan Act)',
    highlights: ['Schedule-D Ready', 'Advocate Reviewed Draft', 'Room-by-Room Inventory'],
    landlordName: 'Mahendra Singhvi'
  }
];

app.get('/api/properties/available', (req, res) => {
  if (!['tenant', 'landlord', 'admin', 'advocate'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Property marketplace access is not available.' });
  }
  return res.json(AVAILABLE_RAJASTHAN_LISTINGS);
});

app.post('/api/properties/apply', requireRole('tenant'), rateLimit(10, 15 * 60 * 1000), (req, res) => {
  const listingId = typeof req.body?.listingId === 'string' ? req.body.listingId : '';
  const listing = AVAILABLE_RAJASTHAN_LISTINGS.find(item => item.id === listingId);
  if (!listing) return res.status(404).json({ error: 'Available property listing not found.' });

  const existing = db.getTenancies(req.user.uid, 'tenant');
  if (existing.some(t => t.propertyId === listing.id)) {
    return res.status(409).json({ error: 'You already have an active or draft tenancy for this property.' });
  }

  const tenancyId = `tenancy-${crypto.randomUUID()}`;
  const created = db.createTenancy({
    id: tenancyId,
    tenancyId,
    propertyId: listing.id,
    propertyName: listing.name,
    propertyAddress: `${listing.name}, ${listing.address}, ${listing.city}, Rajasthan ${listing.pincode}`,
    city: listing.city,
    pincode: listing.pincode,
    tenantId: req.user.uid,
    tenantName: req.user.displayName || 'Tenant',
    tenantEmail: req.user.email || '',
    landlordId: db.getUserById('demo-landlord-mehta') ? 'demo-landlord-mehta' : null,
    landlordName: listing.landlordName,
    monthlyRentPaise: listing.monthlyRentPaise,
    securityDepositPaise: listing.securityDepositPaise,
    depositMonths: 1,
    status: 'draft',
    agreementStatus: 'Sec 22B Draft · Pending Schedule-D',
    createdAt: new Date().toISOString()
  });

  db.recordAuditLog({
    action: 'TENANCY_APPLICATION_CREATED',
    actorUid: req.user.uid,
    targetId: created.id,
    details: { listingId: listing.id, city: listing.city }
  });
  return res.status(201).json({ success: true, tenancy: tenancyApiView(created) });
});

app.get('/api/properties', (req, res) => {
  if (!['tenant', 'landlord', 'admin'].includes(req.user.role)) return res.status(403).json({ error: 'Property access is not available to this account.' });
  const list = req.user.role === 'admin' ? db.getProperties() : db.getProperties(req.user.uid);
  res.json(list.map(propertyApiView));
});

app.post('/api/properties', requireRole('landlord'), (req, res) => {
  const propData = req.body || {};
  if (!hasOnlyKeys(propData, ['name', 'address', 'city', 'pincode', 'propertyType', 'monthlyRentPaise', 'securityDepositPaise'])) return res.status(400).json({ error: 'Unknown or protected property fields were supplied.' });
  if (req.user.role !== 'landlord' || req.user.agentStatus !== 'approved') return res.status(403).json({ error: 'A verified property manager account is required.' });
  if (typeof propData.name !== 'string' || propData.name.trim().length < 2 || propData.name.length > 120 || typeof propData.address !== 'string' || propData.address.length > 300 || typeof propData.city !== 'string' || propData.city.length > 80) return res.status(400).json({ error: 'Property details are invalid.' });
  if (propData.pincode !== undefined && (typeof propData.pincode !== 'string' || !/^\d{6}$/.test(propData.pincode))) return res.status(400).json({ error: 'Postal code is invalid.' });
  const monthlyRentPaise = propData.monthlyRentPaise;
  const securityDepositPaise = propData.securityDepositPaise;
  if (!Number.isSafeInteger(monthlyRentPaise) || monthlyRentPaise <= 0 || monthlyRentPaise >= 1000000000 || !Number.isSafeInteger(securityDepositPaise) || securityDepositPaise < 0 || securityDepositPaise >= 10000000000) return res.status(400).json({ error: 'Rent and deposit must be integer paise in the allowed range.' });
  const newProperty = {
    id: `prop-${crypto.randomUUID()}`,
    propertyId: `prop-${crypto.randomUUID()}`,
    ...propData,
    monthlyRentPaise,
    securityDepositPaise,
    ownerId: req.user.uid,
    state: 'Rajasthan',
    createdAt: new Date().toISOString()
  };

  const created = db.createProperty(newProperty);
  db.recordAuditLog({
    action: 'PROPERTY_REGISTERED',
    actorUid: req.user.uid,
    targetId: created.id,
    details: { name: created.name, city: created.city, state: 'Rajasthan' }
  });
  res.json({ success: true, property: propertyApiView(created) });
});

// 6. Rent Records: List & Create
app.get('/api/rentRecords', (req, res) => {
  const { tenancyId } = req.query;
  const tenancy = db.getTenancyById(tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Tenancy not found.' });
  const list = db.getRentRecords(tenancyId).map(rentRecordApiView);
  res.json(list);
});

app.post('/api/rentRecords', (req, res) => {
  const recordData = req.body || {};
  if (!hasOnlyKeys(recordData, ['tenancyId', 'month', 'amountPaise', 'paymentDate', 'paymentMethod', 'transactionRef', 'isAdvance', 'notes', 'consentAccepted'])) return res.status(400).json({ error: 'Unknown or protected payment fields were supplied.' });
  if (recordData.consentAccepted !== true) return res.status(400).json({ error: 'Consent is required before sharing a rent record with the other tenancy party.' });
  if (!textFieldsWithin(recordData, { tenancyId: 128, month: 40, paymentDate: 32, datePaid: 32, paymentMethod: 40, mode: 40, transactionRef: 120, reference: 120, notes: 1000 }) || (recordData.isAdvance !== undefined && typeof recordData.isAdvance !== 'boolean')) return res.status(400).json({ error: 'A payment ledger field is invalid or too long.' });
  const tenancy = db.getTenancyById(recordData.tenancyId);
  if (!tenancy || tenancy.tenantId !== req.user.uid) return res.status(403).json({ error: 'Only the tenant on this tenancy can add a user-recorded payment entry.' });
  const amountPaise = recordData.amountPaise;
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0 || amountPaise >= 100000000000) return res.status(400).json({ error: 'Payment amount must be a positive integer number of paise.' });
  const newRecord = {
    id: `rec-${crypto.randomUUID()}`,
    ...recordData,
    tenantId: req.user.uid,
    landlordId: tenancy.landlordId,
    amountPaise,
    amount: amountPaise / 100,
    receiptHash: '',
    status: 'recorded_by_tenant',
    createdAt: new Date().toISOString()
  };

  const created = db.createRentRecord(newRecord);
  const rentConsentPurpose = `rent-record:${tenancy.tenancyId || tenancy.id}`;
  db.recordConsent({ uid: req.user.uid, purpose: rentConsentPurpose, policyVersion: process.env.POLICY_VERSION || 'draft-2026-11-28', acceptedAt: new Date().toISOString() });
  db.recordAuditLog({ action: 'CONSENT_ACCEPTED', actorUid: req.user.uid, targetId: req.user.uid, details: { purpose: rentConsentPurpose, policyVersion: process.env.POLICY_VERSION || 'draft-2026-11-28' } });
  if (tenancy.landlordId) db.createNotification({ id: `notice-${crypto.randomUUID()}`, tenancyId: tenancy.tenancyId || tenancy.id, userId: tenancy.landlordId, senderId: req.user.uid, title: 'Rent entry recorded', message: 'The tenant added a self-reported rent entry. This notification does not verify payment.', type: 'rent_record', createdAt: new Date().toISOString() });

  db.recordAuditLog({
    action: 'RENT_RECORDED',
    actorUid: req.user.uid,
    targetId: newRecord.id,
    details: { amountPaise: newRecord.amountPaise, month: newRecord.month, method: newRecord.paymentMethod },
    jurisdiction: 'Rajasthan',
    timestamp: new Date().toISOString()
  });

  res.json({ success: true, record: rentRecordApiView(created) });
});

// 7. Documents: List & Role Scoping
app.get('/api/documents', (req, res) => {
  const { tenancyId } = req.query;
  const tenancy = db.getTenancyById(tenancyId);
  if (!isCaseViewer(tenancy, req.user)) return res.status(404).json({ error: 'Tenancy not found.' });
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
  if (ociObjectStorage.isConfigured()) {
    ociObjectStorage.putObject(storageName, fileBuffer, docData.mimeType).catch(() => {});
  }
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

// Move-in/move-out reports are party-scoped and confirmed by both authenticated tenancy parties.
app.get('/api/condition-reports', (req, res) => {
  const tenancyId = typeof req.query.tenancyId === 'string' ? req.query.tenancyId : '';
  const tenancy = db.getTenancyById(tenancyId);
  if (!isCaseViewer(tenancy, req.user)) return res.status(404).json({ error: 'Tenancy not found.' });
  const reports = db.getConditionReportsByTenancy(tenancyId).map(report => ({
    ...report,
    items: db.getConditionItems(report.id),
    evidence: db.getConditionEvidence(report.id)
  }));
  res.json({ reports });
});

app.post('/api/condition-reports', (req, res) => {
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['tenancyId', 'reportType']) || !['move_in', 'move_out'].includes(body.reportType)) return res.status(400).json({ error: 'A move-in or move-out report type is required.' });
  const tenancy = db.getTenancyById(body.tenancyId);
  if (!isParty(tenancy, req.user.uid) || !['tenant', 'landlord'].includes(req.user.role)) return res.status(404).json({ error: 'Tenancy not found.' });
  const report = db.createConditionReport({ id: `condition-${crypto.randomUUID()}`, tenancyId: body.tenancyId, reportType: body.reportType, createdBy: req.user.uid, createdAt: new Date().toISOString() });
  db.recordAuditLog({ action: 'CONDITION_REPORT_CREATED', actorUid: req.user.uid, targetId: report.id, details: { reportType: report.reportType } });
  return res.status(201).json({ report });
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
  if (!hasOnlyKeys(body, ['documentId', 'consentAccepted']) || typeof body.documentId !== 'string' || body.documentId.length > 128 || body.consentAccepted !== true) return res.status(400).json({ error: 'Choose a tenancy document and confirm consent before sharing it.' });
  const document = db.getDocumentById(body.documentId);
  if (!document || document.tenancyId !== tenancy.id && document.tenancyId !== tenancy.tenancyId || !isParty(tenancy, req.user.uid) || document.accessScope !== 'mutual') return res.status(404).json({ error: 'A mutually shared evidence document was not found.' });
  const evidence = { id: `evidence-${crypto.randomUUID()}`, reportId: report.id, documentId: document.documentId, fileHash: document.sha256Hash || '', serverTimestamp: new Date().toISOString(), createdBy: req.user.uid };
  const evidenceConsentPurpose = `condition-evidence:${report.id}`;
  db.recordConsent({ uid: req.user.uid, purpose: evidenceConsentPurpose, policyVersion: process.env.POLICY_VERSION || 'draft-2026-11-28', acceptedAt: new Date().toISOString() });
  db.recordAuditLog({ action: 'CONSENT_ACCEPTED', actorUid: req.user.uid, targetId: req.user.uid, details: { purpose: evidenceConsentPurpose, policyVersion: process.env.POLICY_VERSION || 'draft-2026-11-28' } });
  db.recordAuditLog({ action: 'CONDITION_EVIDENCE_ADDED', actorUid: req.user.uid, targetId: report.id, details: { documentId: evidence.documentId, fileHash: evidence.fileHash } });
  return res.status(201).json({ evidence: db.addConditionEvidence(evidence) });
});

app.post('/api/condition-reports/:reportId/confirm', rateLimit(5, 5 * 60 * 1000), (req, res) => {
  const report = db.getConditionReportById(req.params.reportId);
  const tenancy = report && db.getTenancyById(report.tenancyId);
  if (!report || !isParty(tenancy, req.user.uid) || !['tenant', 'landlord'].includes(req.user.role)) return res.status(404).json({ error: 'Condition report not found.' });
  if (report.status === 'locked') return res.status(409).json({ error: 'This report is already locked.' });
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['confirmed']) || body.confirmed !== true) return res.status(400).json({ error: 'Explicit confirmation is required.' });
  const alreadyConfirmed = req.user.role === 'tenant' ? report.tenantConfirmedAt : report.landlordConfirmedAt;
  if (alreadyConfirmed) return res.status(409).json({ error: 'Your account already confirmed this report.' });
  const updated = db.confirmConditionReport(report.id, req.user.role, new Date().toISOString());
  db.recordAuditLog({ action: 'CONDITION_REPORT_CONFIRMED', actorUid: req.user.uid, targetId: report.id, details: { status: updated.status } });
  return res.json({ report: updated, locked: updated.status === 'locked' });
});

app.get('/api/condition-reports/compare', (req, res) => {
  const tenancyId = typeof req.query.tenancyId === 'string' ? req.query.tenancyId : '';
  const tenancy = db.getTenancyById(tenancyId);
  if (!isCaseViewer(tenancy, req.user)) return res.status(404).json({ error: 'Tenancy not found.' });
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
  const tenancies = db.getTenancies(req.user.uid, req.user.role).map(tenancyApiView);
  db.recordAuditLog({ action: 'ACCOUNT_EXPORT_REQUESTED', actorUid: req.user.uid, targetId: req.user.uid });
  const payload = {
    exportedAt: new Date().toISOString(),
    profile: auth.publicProfile(user),
    properties: db.getProperties(req.user.uid).map(propertyApiView),
    tenancies,
    rentRecords: tenancies.flatMap(tenancy => db.getRentRecords(tenancy.id || tenancy.tenancyId).map(rentRecordApiView)),
    documentMetadata: tenancies.flatMap(tenancy => db.getDocuments(tenancy.id || tenancy.tenancyId, req.user.role, req.user.uid).map(document => ({
      id: document.id,
      documentId: document.documentId,
      tenancyId: document.tenancyId,
      name: document.name,
      category: document.category,
      accessScope: document.accessScope,
      fileSize: document.fileSize,
      fileSizeBytes: document.fileSizeBytes,
      mimeType: document.mimeType,
      sha256Hash: document.sha256Hash,
      createdAt: document.createdAt
    }))),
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
  const { deletedDocuments, retainedEvidenceDocumentCount } = db.deleteUserPrivateData(user.uid);
  let removedFiles = 0;
  for (const document of deletedDocuments) {
    const fileName = path.basename(document.storagePath || '');
    if (!fileName || fileName !== document.storagePath) continue;
    const filePath = path.resolve(STORAGE_DIR, fileName);
    if (filePath.startsWith(`${path.resolve(STORAGE_DIR)}${path.sep}`) && fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); removedFiles += 1; } catch { /* Metadata has been deleted; an operator can remove an orphan file. */ }
    }
  }
  db.recordAuditLog({ action: 'ACCOUNT_DELETED', actorUid: user.uid, targetId: user.uid, details: { deletedDocumentCount: deletedDocuments.length, retainedEvidenceDocumentCount } });
  res.setHeader('Set-Cookie', 'nyaayos_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
  return res.json({ success: true, removedFiles, deletedDocumentCount: deletedDocuments.length, retainedEvidenceDocumentCount, retained: ['shared tenancy and rent-ledger records', 'hash-chained audit events', 'condition-report evidence documents with uploader identity anonymized'], anonymized: true });
});

// Deposit reminder only: no money is held or transferred.
app.post('/api/deposit-clock', (req, res) => {
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['tenancyId', 'moveOutDate']) || typeof body.moveOutDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.moveOutDate) || !Number.isFinite(Date.parse(`${body.moveOutDate}T00:00:00Z`))) return res.status(400).json({ error: 'A valid move-out date is required.' });
  if (new Date(`${body.moveOutDate}T00:00:00Z`).toISOString().slice(0, 10) !== body.moveOutDate) return res.status(400).json({ error: 'A valid move-out date is required.' });
  const tenancy = db.getTenancyById(body.tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Tenancy not found.' });
  const existing = db.getDepositClockByTenancy(body.tenancyId);
  if (existing) return res.status(409).json({ error: 'A deposit reminder already exists for this tenancy.' });
  const due = new Date(`${body.moveOutDate}T00:00:00Z`);
  const dayOfMonth = due.getUTCDate();
  due.setUTCMonth(due.getUTCMonth() + 1);
  if (due.getUTCDate() !== dayOfMonth) due.setUTCDate(0);
  const clock = db.createDepositClock({ id: `deposit-clock-${crypto.randomUUID()}`, tenancyId: body.tenancyId, createdBy: req.user.uid, moveOutDate: body.moveOutDate, dueDate: due.toISOString().slice(0, 10), createdAt: new Date().toISOString() });
  db.recordAuditLog({ action: 'DEPOSIT_CLOCK_CREATED', actorUid: req.user.uid, targetId: clock.id, details: { tenancyId: tenancy.tenancyId, dueDate: clock.dueDate } });
  const reminderMessage = `Section 22-F information: default deposit is one month's rent unless the agreement says otherwise; refund is due within one month after vacating, less the tenant's actual dues. Target date: ${clock.dueDate}. Information only, not legal advice; no money is transferred.`;
  for (const userId of [tenancy.tenantId, tenancy.landlordId]) db.createNotification({ id: `notice-${crypto.randomUUID()}`, tenancyId: body.tenancyId, userId, senderId: 'system', title: 'Security deposit reminder', message: reminderMessage, type: 'deposit_clock', createdAt: new Date().toISOString() });
  const depositAmountPaise = Number.isSafeInteger(tenancy.securityDepositPaise) ? tenancy.securityDepositPaise : 0;
  return res.status(201).json({ clock, depositAmountPaise });
});

app.get('/api/deposit-clock', (req, res) => {
  const tenancyId = typeof req.query.tenancyId === 'string' ? req.query.tenancyId : '';
  const tenancy = db.getTenancyById(tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Tenancy not found.' });
  const clock = db.getDepositClockByTenancy(tenancyId);
  if (!clock) return res.status(404).json({ error: 'Deposit reminder not found.' });
  const depositAmountPaise = Number.isSafeInteger(tenancy.securityDepositPaise) ? tenancy.securityDepositPaise : 0;
  return res.json({ clock, depositAmountPaise, deductions: db.getDepositDeductions(clock.id) });
});

app.post('/api/deposit-clock/:clockId/deductions', (req, res) => {
  const clock = db.getDepositClockById(req.params.clockId);
  const tenancy = clock && db.getTenancyById(clock.tenancyId);
  if (!clock || !isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Deposit reminder not found.' });
  if (req.user.uid !== tenancy.landlordId || req.user.role !== 'landlord') return res.status(403).json({ error: 'Only the property manager may propose a deduction.' });
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['description', 'amountPaise']) || typeof body.description !== 'string' || !body.description.trim() || body.description.length > 500 || !Number.isSafeInteger(body.amountPaise) || body.amountPaise <= 0) return res.status(400).json({ error: 'A reason and positive integer amount in paise are required.' });
  const totalDepositPaise = Number.isSafeInteger(tenancy.securityDepositPaise) ? tenancy.securityDepositPaise : 0;
  const currentTotalPaise = db.getDepositDeductions(clock.id).reduce((sum, item) => sum + item.amountPaise, 0);
  if (currentTotalPaise + body.amountPaise > totalDepositPaise) return res.status(400).json({ error: 'Proposed deductions cannot exceed the deposit.' });
  const deduction = db.addDepositDeduction({ id: `deposit-deduction-${crypto.randomUUID()}`, clockId: clock.id, createdBy: req.user.uid, description: body.description.trim(), amountPaise: body.amountPaise, status: 'proposed', createdAt: new Date().toISOString() });
  db.recordAuditLog({ action: 'DEPOSIT_DEDUCTION_PROPOSED', actorUid: req.user.uid, targetId: deduction.id, details: { clockId: clock.id, amountPaise: deduction.amountPaise } });
  db.createNotification({ id: `notice-${crypto.randomUUID()}`, tenancyId: tenancy.tenancyId || tenancy.id, userId: tenancy.tenantId, senderId: req.user.uid, title: 'Deposit deduction proposed', message: 'A proposed amount has been added for the tenant to accept or contest. No money was moved; any deduction must reflect the tenant’s actual dues.', type: 'deposit_deduction', createdAt: new Date().toISOString() });
  return res.status(201).json({ deduction });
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
  db.createNotification({ id: `notice-${crypto.randomUUID()}`, tenancyId: tenancy.tenancyId || tenancy.id, userId: tenancy.landlordId, senderId: req.user.uid, title: 'Deposit deduction response', message: `The tenant marked the proposed deduction as ${decision}. No money was moved.`, type: 'deposit_deduction', createdAt: new Date().toISOString() });
  return res.json({ deduction: updated });
});

// 7b. Legal Notices & Section 22F(3) Rent Authority Applications
app.get('/api/legal-notices', (req, res) => {
  const tenancyId = typeof req.query.tenancyId === 'string' ? req.query.tenancyId : '';
  const tenancy = db.getTenancyById(tenancyId);
  if (!isCaseViewer(tenancy, req.user)) return res.status(404).json({ error: 'Tenancy not found.' });
  return res.json(db.getLegalNoticesByTenancy(tenancyId));
});

app.post('/api/legal-notices', rateLimit(10, 15 * 60 * 1000), (req, res) => {
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['tenancyId', 'noticeType', 'subject', 'bodyText', 'voiceTranscriptHi'])) {
    return res.status(400).json({ error: 'Unknown fields were supplied.' });
  }
  if (!textFieldsWithin(body, { tenancyId: 128, noticeType: 40, subject: 200, bodyText: 6000, voiceTranscriptHi: 3000 })) {
    return res.status(400).json({ error: 'A notice field exceeds its maximum length.' });
  }
  if (!['legal_notice', 'section_22f3_application'].includes(body.noticeType) || !body.subject?.trim() || !body.bodyText?.trim()) {
    return res.status(400).json({ error: 'Valid noticeType, subject, and bodyText are required.' });
  }
  const tenancy = db.getTenancyById(body.tenancyId);
  if (!isParty(tenancy, req.user.uid)) return res.status(404).json({ error: 'Tenancy not found.' });

  const notice = db.createLegalNotice({
    id: `notice-${crypto.randomUUID()}`,
    tenancyId: tenancy.tenancyId || tenancy.id,
    createdBy: req.user.uid,
    noticeType: body.noticeType,
    subject: body.subject.trim(),
    bodyText: body.bodyText.trim(),
    voiceTranscriptHi: (body.voiceTranscriptHi || '').trim(),
    status: 'submitted_for_review',
    createdAt: new Date().toISOString()
  });
  db.recordAuditLog({ action: 'LEGAL_NOTICE_SUBMITTED', actorUid: req.user.uid, targetId: notice.id, details: { noticeType: notice.noticeType, tenancyId: notice.tenancyId } });
  return res.status(201).json({ success: true, notice });
});

app.post('/api/legal-notices/:noticeId/review', requireRole('advocate'), (req, res) => {
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['status', 'advocateNotes'])) return res.status(400).json({ error: 'Unknown review fields were supplied.' });
  if (!['advocate_reviewed', 'changes_requested'].includes(body.status) || !textFieldsWithin(body, { advocateNotes: 4000 })) {
    return res.status(400).json({ error: 'Valid review status and notes are required.' });
  }
  const existing = db.getLegalNoticeById(req.params.noticeId);
  const tenancy = existing && db.getTenancyById(existing.tenancyId);
  if (!existing || !isAssignedVerifiedAdvocate(tenancy, req.user)) return res.status(404).json({ error: 'Legal notice not found.' });
  const updated = db.reviewLegalNotice(existing.id, req.user.uid, body.status, (body.advocateNotes || '').trim());
  db.recordAuditLog({ action: 'LEGAL_NOTICE_REVIEWED', actorUid: req.user.uid, targetId: existing.id, details: { status: body.status } });
  return res.json({ success: true, notice: updated });
});

// 7c. Mediation Room with Advocate-Mediator
app.get('/api/mediation', (req, res) => {
  const tenancyId = typeof req.query.tenancyId === 'string' ? req.query.tenancyId : '';
  const tenancy = db.getTenancyById(tenancyId);
  if (!isCaseViewer(tenancy, req.user)) return res.status(404).json({ error: 'Tenancy not found.' });
  return res.json(db.getMediationMessages(tenancyId));
});

app.post('/api/mediation', rateLimit(30, 15 * 60 * 1000), (req, res) => {
  const body = req.body || {};
  if (!hasOnlyKeys(body, ['tenancyId', 'message', 'language'])) return res.status(400).json({ error: 'Unknown mediation fields were supplied.' });
  if (!textFieldsWithin(body, { tenancyId: 128, message: 2000, language: 10 }) || !body.message?.trim()) {
    return res.status(400).json({ error: 'A valid mediation message is required.' });
  }
  const tenancy = db.getTenancyById(body.tenancyId);
  if (!isCaseViewer(tenancy, req.user)) return res.status(404).json({ error: 'Tenancy not found.' });
  const user = db.getUserById(req.user.uid);
  const msg = db.createMediationMessage({
    id: `med-${crypto.randomUUID()}`,
    tenancyId: tenancy.tenancyId || tenancy.id,
    senderUid: req.user.uid,
    senderName: user?.displayName || 'Participant',
    senderRole: req.user.role,
    message: body.message.trim(),
    language: body.language === 'hi' ? 'hi' : 'en',
    createdAt: new Date().toISOString()
  });
  db.recordAuditLog({ action: 'MEDIATION_MESSAGE_POSTED', actorUid: req.user.uid, targetId: tenancy.tenancyId || tenancy.id });
  return res.status(201).json({ success: true, message: msg });
});

// 7d. Year 2 Verified Rental History Certificate
app.get('/api/rental-history-certificate', (req, res) => {
  const tenancyId = typeof req.query.tenancyId === 'string' ? req.query.tenancyId : '';
  const tenancy = db.getTenancyById(tenancyId);
  if (!isCaseViewer(tenancy, req.user)) return res.status(404).json({ error: 'Tenancy not found.' });
  const rentRecords = db.getRentRecords(tenancyId).map(rentRecordApiView);
  const acknowledgedCount = rentRecords.filter(r => r.status === 'Acknowledged').length;
  const totalPaidPaise = rentRecords.reduce((sum, r) => sum + (Number.isSafeInteger(r.amountPaise) ? r.amountPaise : 0), 0);
  const certificateId = `RH-RJ-${(tenancy.tenancyId || tenancy.id).toUpperCase()}`;
  const verificationHash = crypto.createHash('sha256')
    .update(`${certificateId}|${tenancy.tenantId}|${rentRecords.length}|${totalPaidPaise}`)
    .digest('hex');

  return res.json({
    certificateId,
    tenancyId: tenancy.tenancyId || tenancy.id,
    propertyName: tenancy.propertyName,
    city: tenancy.city,
    tenantName: tenancy.tenantName,
    landlordName: tenancy.landlordName,
    startDate: tenancy.startDate,
    endDate: tenancy.endDate,
    disputeStatus: tenancy.disputeStatus || 'None',
    recordedPaymentsCount: rentRecords.length,
    acknowledgedPaymentsCount: acknowledgedCount,
    totalRecordedPaise: totalPaidPaise,
    verificationHash,
    issuedAt: new Date().toISOString()
  });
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
  const queue = db.getAdvocateQueue()
    .filter(item => item.assignedAdvocateId === req.user.uid)
    .map(item => ({ ...item, tenancy: tenancyApiView(db.getTenancyById(item.tenancyId)) }));
  res.json(queue);
});

app.post('/api/advocateQueue/review', requireRole('advocate'), (req, res) => {
  const { caseId, decision, advocateNotes } = req.body || {};
  if (!hasOnlyKeys(req.body, ['caseId', 'decision', 'advocateNotes'])) return res.status(400).json({ error: 'Unknown review fields were supplied.' });
  if (req.user.role !== 'advocate' || !req.user.verifiedAdvocate) return res.status(403).json({ error: 'Verified advocate access is required.' });
  const item = db.getAdvocateQueue().find(entry => entry.id === caseId || entry.tenancyId === caseId);
  if (!item || item.assignedAdvocateId !== req.user.uid) return res.status(404).json({ error: 'Review case not found.' });
  if (!['reviewed', 'changes_requested'].includes(decision) || typeof advocateNotes !== 'string' || advocateNotes.length > 4000 || (decision === 'changes_requested' && !advocateNotes.trim())) return res.status(400).json({ error: 'Choose a valid review action and provide notes when requesting changes.' });
  const tenancy = db.getTenancyById(item.tenancyId);
  if (!tenancy) return res.status(404).json({ error: 'Review case tenancy not found.' });
  const review = db.recordAdvocateReview(caseId, decision === 'changes_requested' ? decision : 'reviewed', advocateNotes.trim());
  if (!review) return res.status(404).json({ error: 'Review case not found.' });
  db.recordAuditLog({ action: 'ADVOCATE_REVIEW_RECORDED', actorUid: req.user.uid, targetId: item.tenancyId, details: { decision } });
  const message = decision === 'changes_requested'
    ? 'The assigned advocate requested changes to the tenancy documents.'
    : 'The assigned advocate recorded a review note. This does not certify identity, legal validity, or enforceability.';
  for (const userId of [tenancy.tenantId, tenancy.landlordId]) {
    if (userId) db.createNotification({ id: `notice-${crypto.randomUUID()}`, tenancyId: item.tenancyId, userId, senderId: req.user.uid, title: 'Advocate review update', message, type: 'agreement', createdAt: new Date().toISOString() });
  }
  return res.json({ success: true, decision, status: review.status, message: 'Review action recorded. It does not determine enforceability.' });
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
  if (!canReadDocument(docData, tenancy, req.user)) return res.status(404).json({ error: 'Document not found.' });
  const safeFileName = path.basename(docData.storagePath || '');
  if (!safeFileName || safeFileName !== docData.storagePath) return res.status(404).json({ error: 'Document file is unavailable.' });
  const storageFile = path.resolve(STORAGE_DIR, safeFileName);
  if (!storageFile.startsWith(`${path.resolve(STORAGE_DIR)}${path.sep}`) || !fs.existsSync(storageFile)) return res.status(404).json({ error: 'Document file is unavailable.' });
  res.setHeader('Content-Type', docData.mimeType || 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  return fs.createReadStream(storageFile).pipe(res);
});

// Document generation stays disabled until templates are legally reviewed and data-bound.
app.post('/api/documents/generate', (req, res) => {
  return res.status(503).json({ error: 'Document generation is unavailable pending legal review of the templates.' });
});

// List Available Vault Files
app.get('/api/documents/vault-files', (req, res) => {
  return res.status(403).json({ error: 'Files are available only through authorized tenancy records.' });
});

// 12. Session-authorized download URL Generator
app.post('/api/getSecureDocumentDownloadUrl', (req, res) => {
  const { documentId } = req.body || {};
  if (!hasOnlyKeys(req.body, ['documentId'])) return res.status(400).json({ error: 'Unknown fields were supplied.' });
  if (!documentId) return res.status(400).json({ error: 'documentId is required.' });
  const doc = db.getDocumentById(documentId);
  if (!doc) return res.status(404).json({ error: 'Document not found.' });
  const tenancy = db.getTenancyById(doc.tenancyId);
  if (!canReadDocument(doc, tenancy, req.user)) return res.status(404).json({ error: 'Document not found.' });

  const streamUrl = `/api/streamDocument?documentId=${encodeURIComponent(documentId)}`;
  res.json({ success: true, downloadUrl: streamUrl });
});

// 13. Scope Update & Deletion
app.post('/api/updateDocumentScope', (req, res) => {
  const { documentId, newScope } = req.body || {};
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
  const { documentId } = req.body || {};
  if (!hasOnlyKeys(req.body, ['documentId', 'callerUid'])) return res.status(400).json({ error: 'Unknown fields were supplied.' });
  if (!documentId) return res.status(400).json({ error: 'documentId is required.' });

  const doc = db.getDocumentById(documentId);
  if (!doc || (doc.uploadedBy !== req.user.uid && req.user.role !== 'admin')) return res.status(404).json({ error: 'Document not found.' });
  if (doc && doc.storagePath) {
    const fullPath = path.resolve(STORAGE_DIR, path.basename(doc.storagePath));
    if (!fullPath.startsWith(`${path.resolve(STORAGE_DIR)}${path.sep}`)) return res.status(400).json({ error: 'Invalid document storage path.' });
    if (fs.existsSync(fullPath)) {
      try { fs.unlinkSync(fullPath); } catch { /* Metadata is deleted; an operator can remove the orphan file. */ }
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
