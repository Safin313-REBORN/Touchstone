import { rateLimit, setStrictCors } from './_lib.mjs';

const pageViews = new Map();
const recentErrors = [];

export default function handler(req, res) {
  setStrictCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!rateLimit(req, res, 60, 60_000)) return;

  if (req.method === 'GET') {
    return res.status(200).json({
      analytics: Object.fromEntries(pageViews.entries()),
      recentErrorCount: recentErrors.length,
      recentErrors: recentErrors.slice(0, 10)
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { type, path, message, stack } = req.body || {};
  if (type === 'pageview' && typeof path === 'string') {
    const cleanPath = path.slice(0, 100);
    pageViews.set(cleanPath, (pageViews.get(cleanPath) || 0) + 1);
    return res.status(200).json({ ok: true });
  }

  if (type === 'error' && typeof message === 'string') {
    recentErrors.unshift({
      at: new Date().toISOString(),
      path: String(path || '/').slice(0, 100),
      message: message.slice(0, 300),
      stack: stack ? String(stack).slice(0, 400) : null
    });
    if (recentErrors.length > 50) recentErrors.pop();
    return res.status(200).json({ ok: true });
  }

  return res.status(400).json({ error: 'Invalid telemetry event' });
}
