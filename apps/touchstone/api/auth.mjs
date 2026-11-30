import crypto from 'node:crypto';
import { logEvent, rateLimit, setStrictCors } from './_lib.mjs';

const SECRET = process.env.TOUCHSTONE_AUTH_SECRET || crypto.randomBytes(32).toString('hex');
const usersByEmail = new Map();
const deletedEmails = new Set();

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hashHex] = String(stored).split(':');
  if (!salt || !hashHex) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const target = Buffer.from(hashHex, 'hex');
  return candidate.length === target.length && crypto.timingSafeEqual(candidate, target);
}

function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const raw = req.headers?.cookie || '';
  const out = {};
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k) out[k] = decodeURIComponent(v.join('='));
  }
  return out;
}

function setSessionCookie(res, token) {
  res.setHeader(
    'Set-Cookie',
    `ts_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`
  );
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'ts_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
}

export default function handler(req, res) {
  setStrictCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!rateLimit(req, res, 25, 60_000)) {
    logEvent('warn', 'auth_rate_limited');
    return;
  }

  if (req.method === 'GET') {
    const cookies = parseCookies(req);
    const session = verifyToken(cookies.ts_session);
    if (!session || deletedEmails.has(session.email)) {
      return res.status(200).json({ authenticated: false, user: null });
    }
    const user = usersByEmail.get(session.email);
    return res.status(200).json({
      authenticated: true,
      user: {
        id: session.sub,
        email: session.email,
        emailVerified: user ? user.emailVerified : Boolean(session.emailVerified)
      }
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { action, email, password, token, newPassword } = req.body || {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (action === 'register') {
    if (!cleanEmail || !cleanEmail.includes('@') || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Valid email and password (8+ characters) are required.' });
    }
    if (usersByEmail.has(cleanEmail)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    deletedEmails.delete(cleanEmail);
    const id = 'usr_' + crypto.createHash('sha256').update(cleanEmail).digest('hex').slice(0, 12);
    const verificationToken = signToken({ type: 'verify', email: cleanEmail, exp: Date.now() + 3600_000 });
    usersByEmail.set(cleanEmail, { id, email: cleanEmail, passwordHash: hashPassword(password), emailVerified: false });
    const sessionToken = signToken({ sub: id, email: cleanEmail, emailVerified: false, exp: Date.now() + 86400_000 });
    setSessionCookie(res, sessionToken);
    return res.status(201).json({
      user: { id, email: cleanEmail, emailVerified: false },
      verificationToken,
      message: 'Account created. Verify your email using the issued verification token.'
    });
  }

  if (action === 'login') {
    if (!cleanEmail || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const user = usersByEmail.get(cleanEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const sessionToken = signToken({
      sub: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      exp: Date.now() + 86400_000
    });
    setSessionCookie(res, sessionToken);
    return res.status(200).json({ user: { id: user.id, email: user.email, emailVerified: user.emailVerified } });
  }

  if (action === 'logout') {
    clearSessionCookie(res);
    return res.status(200).json({ ok: true, message: 'Signed out.' });
  }

  if (action === 'verify_email') {
    const parsed = verifyToken(token);
    if (!parsed || parsed.type !== 'verify') {
      return res.status(400).json({ error: 'Invalid or expired verification token.' });
    }
    const user = usersByEmail.get(parsed.email);
    if (user) user.emailVerified = true;
    const sessionToken = signToken({
      sub: user?.id || 'usr_' + parsed.email,
      email: parsed.email,
      emailVerified: true,
      exp: Date.now() + 86400_000
    });
    setSessionCookie(res, sessionToken);
    return res.status(200).json({ verified: true, email: parsed.email, message: 'Email verified.' });
  }

  if (action === 'request_reset') {
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    const resetToken = signToken({ type: 'reset', email: cleanEmail, exp: Date.now() + 900_000 });
    return res.status(200).json({
      ok: true,
      resetToken,
      message: 'Password reset token generated (valid 15 minutes).'
    });
  }

  if (action === 'reset_password') {
    const parsed = verifyToken(token);
    if (!parsed || parsed.type !== 'reset' || typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({ error: 'Valid reset token and new password (8+ chars) required.' });
    }
    const user = usersByEmail.get(parsed.email);
    if (user) {
      user.passwordHash = hashPassword(newPassword);
    } else {
      const id = 'usr_' + crypto.createHash('sha256').update(parsed.email).digest('hex').slice(0, 12);
      usersByEmail.set(parsed.email, { id, email: parsed.email, passwordHash: hashPassword(newPassword), emailVerified: true });
    }
    return res.status(200).json({ ok: true, message: 'Password updated. You can now sign in.' });
  }

  if (action === 'delete_account') {
    const cookies = parseCookies(req);
    const session = verifyToken(cookies.ts_session);
    if (!session) {
      return res.status(401).json({ error: 'Authentication required to delete account.' });
    }
    usersByEmail.delete(session.email);
    deletedEmails.add(session.email);
    clearSessionCookie(res);
    return res.status(200).json({ deleted: true, email: session.email, message: 'Account deleted.' });
  }

  return res.status(400).json({ error: `Unknown auth action: ${action}` });
}
