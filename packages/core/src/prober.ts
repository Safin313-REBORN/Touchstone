import { THREAT_CORPUS } from './corpus.js';
import type { AgentNetworkDef, Finding } from './types.js';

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
      for (const sig of THREAT_CORPUS) {
        const regex = new RegExp(sig.pattern, sig.flags);
        const match = loc.text.match(regex);
        if (match) {
          findings.push({
            id: sig.id,
            severity: 'warn',
            specRef: `MVP §5 (Untrusted instructions · Heuristic · ${sig.category})`,
            title: sig.title,
            heuristic: true,
            evidence: `[Heuristic] Matched "${match[0]}" in ${loc.label}. Peer text is untrusted input; flagged for review, not proof of intent.`,
            howToFix: sig.howToFix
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
      evidence: `[Heuristic] Scanned ${agents.length} agent(s) against ${THREAT_CORPUS.length} threat signatures; no hostile patterns matched.`,
      howToFix: 'No action needed.'
    });
  }

  return findings;
}
