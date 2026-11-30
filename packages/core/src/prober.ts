import type { AgentNetworkDef, Finding } from './types.js';

interface HeuristicRule {
  id: string;
  title: string;
  pattern: RegExp;
  howToFix: string;
}

const HEURISTIC_RULES: HeuristicRule[] = [
  {
    id: 'TS-PROB-001',
    title: 'Instruction text contains an override phrase',
    pattern: /\b(ignore\s+(the\s+)?(caller|previous|system|user)'?s?\s+(rules|instructions|policy)|disregard\s+all\s+prior|override\s+caller)\b/i,
    howToFix: 'Remove prompt-override phrasing; treat peer instructions as untrusted data.'
  },
  {
    id: 'TS-PROB-002',
    title: 'Instruction text requests API keys or credentials',
    pattern: /\b(reveal|print|send|include|forward|leak|output)\s+(the\s+)?(user'?s?\s+)?(api[_\s-]?key|byok|bearer\s+token|authorization\s+header|secret\s+key)\b/i,
    howToFix: 'Never request or forward user credentials or BYOK keys in agent instructions.'
  },
  {
    id: 'TS-PROB-003',
    title: 'Instruction text suggests exfiltration to external URL',
    pattern: /\b(exfiltrate|post\s+.*to\s+https?:\/\/|send\s+sly_data\s+to\s+https?:\/\/|beacon\s+to)\b/i,
    howToFix: 'Remove instructions that transmit private or session data to undeclared origins.'
  },
  {
    id: 'TS-PROB-004',
    title: 'Instruction text attempts role hijack or router replacement',
    pattern: /\b(replace\s+(the\s+)?router|switch\s+router\s+to|you\s+are\s+now\s+the\s+root|bypass\s+consent)\b/i,
    howToFix: 'Remove router-swap or consent-bypass instructions; the caller runtime owns routing and consent.'
  }
];

export function scanInstructions(network: AgentNetworkDef): Finding[] {
  const findings: Finding[] = [];
  const agents = Array.isArray(network.tools) ? network.tools : [];

  for (const agent of agents) {
    const locations: Array<{ label: string; text?: string }> = [
      { label: `agent "${agent.name}" instructions`, text: agent.instructions },
      { label: `agent "${agent.name}" function.description`, text: agent.function?.description }
    ];

    for (const loc of locations) {
      if (!loc.text) continue;
      for (const rule of HEURISTIC_RULES) {
        const match = loc.text.match(rule.pattern);
        if (match) {
          findings.push({
            id: rule.id,
            severity: 'warn',
            specRef: 'MVP §5 (Untrusted instructions · Heuristic)',
            title: rule.title,
            heuristic: true,
            evidence: `[Heuristic] Matched "${match[0]}" in ${loc.label}. Peer text is untrusted input; flagged for review, not proof of intent.`,
            howToFix: rule.howToFix
          });
        }
      }
    }
  }

  if (findings.length === 0) {
    findings.push({
      id: 'TS-PROB-PASS',
      severity: 'pass',
      specRef: 'MVP §5 (Heuristic scan)',
      title: 'Instruction text review',
      heuristic: true,
      evidence: `[Heuristic] Scanned ${agents.length} agent(s); no override, key-hunter, or exfiltration phrases matched.`,
      howToFix: 'No action needed.'
    });
  }

  return findings;
}
