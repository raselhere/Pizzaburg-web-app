import crypto from 'node:crypto';
import db from './db.js';

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
export const COOKIE_NAME = 'pb_admin_token';
export const CUSTOMER_COOKIE_NAME = 'pb_customer_token';

export function normalizePhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length >= 13) {
    digits = digits.slice(2);
  }
  return digits;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createSession(adminId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  db.prepare('INSERT INTO sessions (token, admin_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    adminId,
    expiresAt
  );
  return { token, expiresAt };
}

export function deleteSession(token) {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function createCustomerSession(customerId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  db.prepare(
    'INSERT INTO customer_sessions (token, customer_id, expires_at) VALUES (?, ?, ?)'
  ).run(token, customerId, expiresAt);
  return { token, expiresAt };
}

export function deleteCustomerSession(token) {
  if (!token) return;
  db.prepare('DELETE FROM customer_sessions WHERE token = ?').run(token);
}

export function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

export function extractToken(req) {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[COOKIE_NAME] || null;
}

export function extractCustomerToken(req) {
  const headerToken = req.headers['x-customer-token'];
  if (headerToken && typeof headerToken === 'string') {
    return headerToken.trim();
  }
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[CUSTOMER_COOKIE_NAME] || null;
}

export function getAdminFromRequest(req) {
  const token = extractToken(req);
  if (!token) return null;

  const row = db
    .prepare(
      `SELECT s.token, s.expires_at, a.id, a.email, a.name
       FROM sessions s
       JOIN admins a ON a.id = s.admin_id
       WHERE s.token = ?`
    )
    .get(token);

  if (!row) return null;
  if (row.expires_at < Date.now()) {
    deleteSession(token);
    return null;
  }
  return { id: row.id, email: row.email, name: row.name, token: row.token };
}

export function getCustomerFromRequest(req) {
  const token = extractCustomerToken(req);
  if (!token) return null;

  const row = db
    .prepare(
      `SELECT s.token, s.expires_at, c.id, c.name, c.phone, c.address
       FROM customer_sessions s
       JOIN customers c ON c.id = s.customer_id
       WHERE s.token = ?`
    )
    .get(token);

  if (!row) return null;
  if (row.expires_at < Date.now()) {
    deleteCustomerSession(token);
    return null;
  }
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    address: row.address || '',
    token: row.token
  };
}

export function requireAdmin(req, res, next) {
  const admin = getAdminFromRequest(req);
  if (!admin) {
    return res.status(401).json({ error: 'Unauthorized. Please log in as admin.' });
  }
  req.admin = admin;
  next();
}

export function requireCustomer(req, res, next) {
  const customer = getCustomerFromRequest(req);
  if (!customer) {
    return res.status(401).json({ error: 'Please log in to your customer account.' });
  }
  req.customer = customer;
  next();
}
