import {
  auditSiteBundle,
  generatePassportKeyPair,
  lookupRuleKnowledge,
  searchKnowledge,
  signPassport,
  verifyPassport
} from './_core.mjs';

export const SPEC_PIN_COMMIT = 'e4a8727d5c6807233b8976f28494bbdac7bc1c6e';

const rateBuckets = new Map();

export function rateLimit(req, res, maxRequests = 30, windowMs = 60_000) {
  const fwd = req.headers?.['x-forwarded-for'];
  const ip = (Array.isArray(fwd) ? fwd[0] : String(fwd || 'local')).split(',')[0].trim();
  const now = Date.now();
  const bucket = rateBuckets.get(ip) || [];
  const fresh = bucket.filter((ts) => now - ts < windowMs);
  if (fresh.length >= maxRequests) {
    res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
    res.status(429).json({ error: 'Too many requests. Please slow down and try again shortly.' });
    return false;
  }
  fresh.push(now);
  rateBuckets.set(ip, fresh);
  res.setHeader('X-RateLimit-Limit', String(maxRequests));
  res.setHeader('X-RateLimit-Remaining', String(maxRequests - fresh.length));
  return true;
}

const ALLOWED_AUTH_ORIGINS = new Set([
  'https://touchstone-chi-two.vercel.app',
  'https://touchstone-harbor-travel.vercel.app'
]);

export function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

export function setStrictCors(req, res) {
  const origin = req.headers?.origin;
  if (
    origin &&
    (ALLOWED_AUTH_ORIGINS.has(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

export function logEvent(level, event, meta = {}) {
  console.log(JSON.stringify({ ts: new Date().toISOString(), level, event, ...meta }));
}

export function isSafePublicUrl(rawUrl) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'Invalid URL' };
  }
  if (u.protocol !== 'https:') {
    return { ok: false, reason: 'Only HTTPS URLs are permitted for server-side inspection' };
  }
  const host = u.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.example') ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === '[::1]' ||
    host === '::1' ||
    host === '0.0.0.0'
  ) {
    return { ok: false, reason: `Blocked private, loopback, or reserved host: ${host}` };
  }
  return { ok: true, url: u };
}

async function boundedFetchText(url, maxBytes = 524288) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const resp = await fetch(url, {
      method: 'GET',
      credentials: 'omit',
      redirect: 'manual',
      signal: controller.signal
    });
    if (resp.status >= 300 && resp.status < 400) {
      throw new Error(`Redirect blocked (${resp.status}) at ${url}`);
    }
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} fetching ${url}`);
    }
    const text = await resp.text();
    if (text.length > maxBytes) {
      throw new Error(`Response exceeded ${maxBytes} bytes limit`);
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export function enrichFindings(findings) {
  return findings.map((f) => ({
    ...f,
    knowledge: lookupRuleKnowledge(f.id) || null
  }));
}

let serverKeyPair = null;
async function getServerKeyPair() {
  if (!serverKeyPair) {
    serverKeyPair = await generatePassportKeyPair();
  }
  return serverKeyPair;
}

export async function runServerAudit(body) {
  const { targetUrl, requestedNetwork, manifestRaw, networkRaw, linksRaw } = body || {};
  if (!targetUrl || typeof targetUrl !== 'string') {
    throw new Error('targetUrl is required');
  }

  let manText = manifestRaw;
  let netText = networkRaw;
  let linksText = linksRaw ?? null;
  let reqNet = requestedNetwork;

  if (!manText || !netText) {
    const safety = isSafePublicUrl(targetUrl);
    if (!safety.ok) {
      throw new Error(safety.reason);
    }
    const u = safety.url;
    const parts = u.pathname.split('/').filter(Boolean);
    let baseUrl = u.origin;
    if (parts.length > 0 && !targetUrl.endsWith('agent-manifest.json')) {
      reqNet = reqNet || parts[parts.length - 1];
      const baseParts = parts.slice(0, -1);
      baseUrl = `${u.origin}${baseParts.length ? '/' + baseParts.join('/') : ''}`;
    } else if (targetUrl.endsWith('agent-manifest.json')) {
      baseUrl = targetUrl.replace(/\/agent-manifest\.json$/, '');
    }

    manText = await boundedFetchText(`${baseUrl}/agent-manifest.json`);
    const manJson = JSON.parse(manText);
    const entry = manJson.networks?.find((n) => n.name === reqNet) || manJson.networks?.[0];
    if (!entry) throw new Error('No matching network entry in manifest');
    const netUrl = new URL(entry.hocon, `${baseUrl}/`).toString();
    const netSafety = isSafePublicUrl(netUrl);
    if (!netSafety.ok) throw new Error(`Network definition URL blocked: ${netSafety.reason}`);
    netText = await boundedFetchText(netUrl);

    try {
      linksText = await boundedFetchText(`${baseUrl}/links.json`);
    } catch {
      linksText = null;
    }
  }

  const out = await auditSiteBundle({
    targetUrl,
    requestedNetwork: reqNet,
    manifestRaw: manText,
    networkRaw: netText,
    linksRaw: linksText,
    corsVerified: true
  });

  const kp = await getServerKeyPair();
  const signed = await signPassport(out.report, kp);

  return {
    report: signed,
    enrichedFindings: enrichFindings(out.findings),
    graph: out.graph || null
  };
}

export { lookupRuleKnowledge, searchKnowledge, verifyPassport };
