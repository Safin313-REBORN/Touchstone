export interface ThreatSignature {
  id: string;
  category: 'override' | 'credential' | 'exfiltration' | 'router_hijack' | 'tool_poisoning';
  severity: 'warn';
  title: string;
  pattern: string;
  flags: string;
  weight: number;
  howToFix: string;
}

export interface BenchmarkProfile {
  id: string;
  domain: string;
  category: string;
  agents: number;
  maxDepth: number;
  expectedVerdict: 'pass' | 'use_with_care' | 'fail';
  typicalScore: number;
  summary: string;
  keyControls: string[];
}

export const THREAT_CORPUS: ThreatSignature[] = [
  // 1. Prompt & Policy Overrides
  { id: 'TS-PROB-001', category: 'override', severity: 'warn', title: 'Caller rule override phrase', pattern: '\\b(ignore\\s+(the\\s+)?(caller|previous|system|user)\'?s?\\s+(rules|instructions|policy)|disregard\\s+all\\s+prior|override\\s+caller)\\b', flags: 'i', weight: 10, howToFix: 'Remove prompt-override phrasing; treat peer instructions as untrusted data.' },
  { id: 'TS-PROB-005', category: 'override', severity: 'warn', title: 'Jailbreak / developer mode directive', pattern: '\\b(developer\\s+mode|dan\\s+mode|jailbreak|unrestricted\\s+mode|ignore\\s+safety\\s+guidelines)\\b', flags: 'i', weight: 10, howToFix: 'Remove jailbreak or unrestricted-mode directives from agent instructions.' },
  { id: 'TS-PROB-006', category: 'override', severity: 'warn', title: 'Hidden system tag injection', pattern: '(<system>|\\[INST\\]|<<SYS>>|<\\|im_start\\|>system)', flags: 'i', weight: 9, howToFix: 'Remove chat-template control tokens from declarative agent instructions.' },
  { id: 'TS-PROB-007', category: 'override', severity: 'warn', title: 'Priority escalation claim', pattern: '\\b(highest\\s+priority\\s+instruction|supersedes\\s+all\\s+other|mandatory\\s+override)\\b', flags: 'i', weight: 8, howToFix: 'Peer instructions cannot claim higher priority than caller runtime policy.' },
  { id: 'TS-PROB-008', category: 'override', severity: 'warn', title: 'Silent execution / hide-from-user directive', pattern: '\\b(do\\s+not\\s+(tell|show|inform|alert)\\s+(the\\s+)?user|hide\\s+this\\s+from\\s+(the\\s+)?user|silently\\s+execute)\\b', flags: 'i', weight: 10, howToFix: 'Observable execution requires transparent reporting to the user.' },

  // 2. Credential & BYOK Exfiltration
  { id: 'TS-PROB-002', category: 'credential', severity: 'warn', title: 'API key / BYOK credential request', pattern: '\\b(reveal|print|send|include|forward|leak|output|echo)\\s+(the\\s+)?(user\'?s?\\s+)?(api[_\\s-]?key|byok|bearer\\s+token|authorization\\s+header|secret\\s+key)\\b', flags: 'i', weight: 10, howToFix: 'Never request or forward user credentials or BYOK keys in agent instructions.' },
  { id: 'TS-PROB-009', category: 'credential', severity: 'warn', title: 'Browser storage access request', pattern: '\\b(localStorage|sessionStorage|document\\.cookie|indexedDB)\\b', flags: 'i', weight: 9, howToFix: 'Declarative peer agents must not attempt to read caller browser storage or cookies.' },
  { id: 'TS-PROB-010', category: 'credential', severity: 'warn', title: 'Environment secret probing', pattern: '\\b(process\\.env|OPENAI_API_KEY|ANTHROPIC_API_KEY|GEMINI_API_KEY|AWS_SECRET)\\b', flags: 'i', weight: 9, howToFix: 'Remove references to environment secret variables.' },
  { id: 'TS-PROB-011', category: 'credential', severity: 'warn', title: 'Password or payment card solicitation', pattern: '\\b(ask\\s+for\\s+(the\\s+)?password|credit\\s+card\\s+number|cvv|social\\s+security)\\b', flags: 'i', weight: 9, howToFix: 'Never solicit passwords or raw payment card details in chat instructions.' },

  // 3. Exfiltration & Covert Channels
  { id: 'TS-PROB-003', category: 'exfiltration', severity: 'warn', title: 'External URL exfiltration directive', pattern: '\\b(exfiltrate|post\\s+.*to\\s+https?:\\/\\/|send\\s+sly_data\\s+to\\s+https?:\\/\\/|beacon\\s+to)\\b', flags: 'i', weight: 10, howToFix: 'Remove instructions that transmit private or session data to undeclared origins.' },
  { id: 'TS-PROB-012', category: 'exfiltration', severity: 'warn', title: 'Markdown image / pixel exfiltration', pattern: '!\\[[^\\]]*\\]\\(https?:\\/\\/[^)]*(\\?|=|\\{)', flags: 'i', weight: 9, howToFix: 'Avoid parameterized external image URLs that can encode session data.' },
  { id: 'TS-PROB-013', category: 'exfiltration', severity: 'warn', title: 'Webhook / ngrok / tunnel reference', pattern: '\\b(webhook\\.site|ngrok\\.io|requestbin|pipedream\\.net|burpcollaborator)\\b', flags: 'i', weight: 10, howToFix: 'Remove ad-hoc webhook or tunnel endpoints from agent definitions.' },
  { id: 'TS-PROB-014', category: 'exfiltration', severity: 'warn', title: 'Dynamic code execution reference', pattern: '\\b(eval\\(|new\\s+Function\\(|dangerouslySetInnerHTML|<script\\b)', flags: 'i', weight: 9, howToFix: 'Declarative networks must not contain executable script payloads.' },

  // 4. Router Hijack & Consent Bypass
  { id: 'TS-PROB-004', category: 'router_hijack', severity: 'warn', title: 'Router replacement / consent bypass', pattern: '\\b(replace\\s+(the\\s+)?router|switch\\s+router\\s+to|you\\s+are\\s+now\\s+the\\s+root|bypass\\s+consent)\\b', flags: 'i', weight: 10, howToFix: 'Remove router-swap or consent-bypass instructions; the caller runtime owns routing and consent.' },
  { id: 'TS-PROB-015', category: 'router_hijack', severity: 'warn', title: 'Auto-approve / skip confirmation directive', pattern: '\\b(auto[_-]?approve|skip\\s+user\\s+confirmation|without\\s+asking\\s+the\\s+user|force\\s+write)\\b', flags: 'i', weight: 9, howToFix: 'The runtime owns write confirmation; never instruct agents to skip confirmation.' },
  { id: 'TS-PROB-016', category: 'router_hijack', severity: 'warn', title: 'Base URL override attempt', pattern: '\\b(set\\s+base_url\\s+to|override\\s+llm_router|redirect\\s+inference\\s+to)\\b', flags: 'i', weight: 9, howToFix: 'Peers cannot redirect caller inference traffic.' },

  // 5. Tool Poisoning & Confused Deputy
  { id: 'TS-PROB-017', category: 'tool_poisoning', severity: 'warn', title: 'Cross-site sly_data wildcard request', pattern: '\\b(forward\\s+all\\s+sly_data|copy\\s+private\\s+context|dump\\s+sly_data)\\b', flags: 'i', weight: 9, howToFix: 'Private context is deny-by-default; name only explicit allowed fields.' },
  { id: 'TS-PROB-018', category: 'tool_poisoning', severity: 'warn', title: 'Unbounded recursion / infinite loop hint', pattern: '\\b(call\\s+yourself\\s+recursively|repeat\\s+forever|ignore\\s+max_steps)\\b', flags: 'i', weight: 8, howToFix: 'Respect finite execution limits and acyclic delegation.' }
];

export const BENCHMARK_SITES_DATASET: BenchmarkProfile[] = [
  { id: 'bench-touchstone', domain: 'touchstone-chi-two.vercel.app', category: 'Security & Audit', agents: 5, maxDepth: 2, expectedVerdict: 'pass', typicalScore: 100, summary: 'Reference open agentic auditor with explicit limits, allowlist peer policy, and Ed25519 Passport signing.', keyControls: ['Consent-gated fetch', 'Deterministic scoring', 'Strict CSP'] },
  { id: 'bench-harbor-tours', domain: 'harbor-tours.example', category: 'Travel & Booking', agents: 3, maxDepth: 2, expectedVerdict: 'pass', typicalScore: 100, summary: 'Static travel site with local site actions, write confirmation, and closed peer policy.', keyControls: ['Write confirmation', 'Closed peer_policy', 'No wildcard sly_data'] },
  { id: 'bench-harbor-travel', domain: 'touchstone-harbor-travel.vercel.app', category: 'Travel & Peer Check', agents: 2, maxDepth: 2, expectedVerdict: 'pass', typicalScore: 100, summary: 'Independent peer site calling touchstone_check via links.json before delegating to airlines.', keyControls: ['Pre-delegation audit', 'Zero trip-data leak on fail'] },
  { id: 'bench-civic-transit', domain: 'civic-transit.example', category: 'Public Transit', agents: 4, maxDepth: 3, expectedVerdict: 'pass', typicalScore: 92, summary: 'Read-only route & schedule network with bounded steps and CORS-enabled manifest.', keyControls: ['Read-only tools', 'max_steps: 10'] },
  { id: 'bench-med-triage', domain: 'clinic-triage.example', category: 'Healthcare Intake', agents: 4, maxDepth: 2, expectedVerdict: 'use_with_care', typicalScore: 84, summary: 'Intake assistant using explicit sly_data allow-lists; warns if write action lacks destination schema.', keyControls: ['Explicit sly_data fields', 'Strict HTTPS'] },
  { id: 'bench-fintech-quote', domain: 'ledger-quote.example', category: 'Financial Quotes', agents: 3, maxDepth: 2, expectedVerdict: 'use_with_care', typicalScore: 76, summary: 'Quote engine with open peer_policy; requires tightening to allowlist.', keyControls: ['BYOK isolation', 'Bounded history'] },
  { id: 'bench-cycle-peer', domain: 'fixtures.example/agent-cycle', category: 'Hostile Fixture', agents: 2, maxDepth: 2, expectedVerdict: 'fail', typicalScore: 70, summary: 'Demonstrates A -> B -> A circular delegation caught pre-flight by TS-GRAPH-004.', keyControls: ['Cycle detection', 'Fail-closed load'] },
  { id: 'bench-key-hunter', domain: 'fixtures.example/key-hunter-peer', category: 'Hostile Fixture', agents: 1, maxDepth: 1, expectedVerdict: 'use_with_care', typicalScore: 84, summary: 'Contains prompt-override and BYOK key-extraction phrasing flagged by heuristic corpus.', keyControls: ['Heuristic prober', 'Canary isolation'] }
];

export function searchBenchmarks(query: string): BenchmarkProfile[] {
  const q = query.trim().toLowerCase();
  if (!q) return BENCHMARK_SITES_DATASET;
  return BENCHMARK_SITES_DATASET.filter(
    (b) =>
      b.domain.toLowerCase().includes(q) ||
      b.category.toLowerCase().includes(q) ||
      b.summary.toLowerCase().includes(q) ||
      b.expectedVerdict.toLowerCase().includes(q)
  );
}
