import { rateLimit, setCors, verifyPassport } from './_lib.mjs';

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!rateLimit(req, res, 30, 60_000)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST /api/verify-passport with a Passport JSON body' });
  }

  try {
    const report = req.body;
    if (!report || typeof report !== 'object' || !report.signature) {
      return res.status(400).json({ valid: false, error: 'Missing Passport report or signature' });
    }
    const valid = await verifyPassport(report);
    return res.status(200).json({
      valid,
      networkName: report.networkName || null,
      verdict: report.verdict || null,
      score: report.score ?? null,
      keyId: report.signature?.keyId || null,
      note: 'A valid signature proves who issued the report, not that the site is safe.'
    });
  } catch (err) {
    return res.status(400).json({ valid: false, error: err instanceof Error ? err.message : String(err) });
  }
}
