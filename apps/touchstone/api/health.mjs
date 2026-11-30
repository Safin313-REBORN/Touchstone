import { SPEC_PIN_COMMIT, searchKnowledge, setCors } from './_lib.mjs';

export default function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  return res.status(200).json({
    service: 'touchstone-backend',
    status: 'ok',
    specPin: SPEC_PIN_COMMIT,
    profile: 'MVP Profile 0.2',
    knowledgeRulesCount: searchKnowledge('').length,
    endpoints: ['/api/health', '/api/knowledge', '/api/audit', '/api/verify-passport', '/api/mcp']
  });
}
