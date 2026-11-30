import { lookupRuleKnowledge, searchKnowledge, setCors } from './_lib.mjs';

export default function handler(req, res) {
  setCors(res);
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  if (req.method === 'OPTIONS') return res.status(204).end();

  const { ruleId, q } = req.query || {};
  if (ruleId) {
    const entry = lookupRuleKnowledge(String(ruleId));
    if (!entry) return res.status(404).json({ error: `Rule "${ruleId}" not found` });
    return res.status(200).json({ rule: entry });
  }

  const results = searchKnowledge(q ? String(q) : '');
  return res.status(200).json({
    count: results.length,
    results
  });
}
