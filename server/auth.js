const crypto = require('crypto');

const TOKEN_TTL_SECONDS = 30 * 60;
const SESSION_SECRET = process.env.SESSION_SECRET || '';

function isConfigured() {
  return Buffer.byteLength(SESSION_SECRET) >= 32;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString('base64url')}$${derived.toString('base64url')}`;
}

function verifyPassword(password, encoded) {
  if (typeof encoded !== 'string') return false;
  const parts = encoded.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, n, r, p, saltText, hashText] = parts;
  if (n !== '16384' || r !== '8' || p !== '1') return false;
  try {
    const salt = Buffer.from(saltText, 'base64url');
    const expected = Buffer.from(hashText, 'base64url');
    const actual = crypto.scryptSync(password, salt, expected.length, { N: 16384, r: 8, p: 1 });
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function signSession(user) {
  if (!isConfigured()) throw new Error('Session signing is not configured.');
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    sub: user.uid,
    role: user.role || 'tenant',
    ver: Number(user.token_version ?? user.tokenVersion ?? 0),
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS
  })).toString('base64url');
  const content = `${header}.${payload}`;
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(content).digest('base64url');
  return `${content}.${signature}`;
}

function verifySession(token) {
  if (!isConfigured() || typeof token !== 'string') return null;
  const pieces = token.split('.');
  if (pieces.length !== 3) return null;
  const content = `${pieces[0]}.${pieces[1]}`;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(content).digest();
  let supplied;
  try { supplied = Buffer.from(pieces[2], 'base64url'); } catch { return null; }
  if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) return null;
  try {
    const header = JSON.parse(Buffer.from(pieces[0], 'base64url').toString('utf8'));
    const payload = JSON.parse(Buffer.from(pieces[1], 'base64url').toString('utf8'));
    if (header.alg !== 'HS256' || !payload.sub || !Number.isFinite(payload.exp) || payload.exp <= Date.now() / 1000) return null;
    return payload;
  } catch { return null; }
}

function publicProfile(user) {
  return {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    phone: user.phone || '',
    role: user.role || 'tenant',
    agentStatus: user.agentStatus || 'none',
    verifiedAdvocate: Boolean(user.verifiedAdvocate),
    jurisdiction: user.jurisdiction || 'Rajasthan'
  };
}

module.exports = { isConfigured, hashPassword, verifyPassword, signSession, verifySession, publicProfile, TOKEN_TTL_SECONDS };

