import { rateLimit, runServerAudit, setCors } from './_lib.mjs';

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!rateLimit(req, res, 20, 60_000)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST /api/audit with { targetUrl, manifestRaw?, networkRaw? }' });
  }

  try {
    const result = await runServerAudit(req.body);
    return res.status(200).json(result);
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
