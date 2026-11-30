import { lookupRuleKnowledge, rateLimit, runServerAudit, searchKnowledge, setCors, verifyPassport } from './_lib.mjs';

const MCP_TOOLS = [
  {
    name: 'assess_peer',
    description: 'Audit an open agentic website (HTTPS public URL or inline manifestRaw/networkRaw) against MVP Profile 0.2.',
    inputSchema: {
      type: 'object',
      required: ['targetUrl'],
      properties: {
        targetUrl: { type: 'string' },
        manifestRaw: { type: 'string' },
        networkRaw: { type: 'string' }
      }
    }
  },
  {
    name: 'lookup_spec_rule',
    description: 'Search or look up Touchstone MVP Profile 0.2 security rules, threat models, and remediation snippets.',
    inputSchema: {
      type: 'object',
      properties: {
        ruleId: { type: 'string' },
        query: { type: 'string' }
      }
    }
  },
  {
    name: 'verify_passport',
    description: 'Verify the Ed25519 signature of a Touchstone Passport report.',
    inputSchema: {
      type: 'object',
      required: ['report'],
      properties: {
        report: { type: 'object' }
      }
    }
  }
];

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!rateLimit(req, res, 30, 60_000)) return;

  if (req.method === 'GET') {
    return res.status(200).json({
      protocol: 'mcp-jsonrpc-2.0',
      server: 'touchstone-knowledge-mcp',
      version: '0.1.0',
      tools: MCP_TOOLS
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { id = null, method, params = {} } = req.body || {};

  if (method === 'tools/list') {
    return res.status(200).json({ jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } });
  }

  if (method === 'tools/call') {
    try {
      const { name, arguments: args = {} } = params;
      if (name === 'lookup_spec_rule') {
        const data = args.ruleId
          ? { rule: lookupRuleKnowledge(String(args.ruleId)) || null }
          : { results: searchKnowledge(String(args.query || '')) };
        return res.status(200).json({
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data }
        });
      }
      if (name === 'assess_peer') {
        const out = await runServerAudit(args);
        const summary = {
          verdict: out.report.verdict,
          score: out.report.score,
          reasons: out.report.findings.filter((f) => f.severity !== 'pass').map((f) => `${f.id}: ${f.title}`),
          reportHash: out.report.pins.networkSha256,
          checkedAt: out.report.checkedAt
        };
        return res.status(200).json({
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(summary) }], structuredContent: summary }
        });
      }
      if (name === 'verify_passport') {
        const valid = await verifyPassport(args.report);
        return res.status(200).json({
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify({ valid }) }], structuredContent: { valid } }
        });
      }
      return res.status(200).json({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown tool: ${name}` }
      });
    } catch (err) {
      return res.status(200).json({
        jsonrpc: '2.0',
        id,
        error: { code: -32000, message: err instanceof Error ? err.message : String(err) }
      });
    }
  }

  return res.status(200).json({
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Unsupported method: ${method}` }
  });
}
