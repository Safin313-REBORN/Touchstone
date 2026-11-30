export interface RuleKnowledge {
  id: string;
  specRef: string;
  title: string;
  severity: 'fail' | 'warn' | 'info';
  threatModel: string;
  whyItMatters: string;
  remediationSnippet: string;
  gauntletFixture?: string;
}

export const SPEC_KNOWLEDGE: RuleKnowledge[] = [
  {
    id: 'TS-MAN-001',
    specRef: 'MVP §3.3 (agent-manifest.json, MUST)',
    title: 'Manifest structure & required network fields',
    severity: 'fail',
    threatModel: 'Unparseable or ambiguous site index prevents deterministic peer resolution.',
    whyItMatters:
      'Every conforming agentic site must publish agent-manifest.json at its base with a non-empty networks array where each entry declares name, front_man, and hocon.',
    remediationSnippet: `{
  "brand": "Example Site",
  "networks": [
    { "name": "concierge", "front_man": "front", "hocon": "./agents/concierge.network.json" }
  ],
  "peer_policy": { "mode": "closed" }
}`,
    gauntletFixture: 'good-two-agents'
  },
  {
    id: 'TS-MAN-002',
    specRef: 'MVP §3.2 (Published network resolution, MUST)',
    title: 'Exact network name match (fail rather than substitute)',
    severity: 'fail',
    threatModel: 'Silent substitution could route a caller to an unintended or less-trusted network.',
    whyItMatters:
      'When a peer URL ends in /<network_name>, the runtime must select the exact matching entry in agent-manifest.json and fail closed if absent.',
    remediationSnippet: `"networks": [{ "name": "exact_network_name", "front_man": "concierge", "hocon": "./exact.network.json" }]`
  },
  {
    id: 'TS-NET-001',
    specRef: 'MVP §2.1 (Minimum Network Content, MUST)',
    title: 'Resolved network definition schema',
    severity: 'fail',
    threatModel: 'Malformed agent graphs cannot be validated before model execution.',
    whyItMatters:
      'The browser runtime must parse and validate metadata and the tools array before any LLM call.',
    remediationSnippet: `{
  "metadata": { "description": "Short network description" },
  "max_steps": 12,
  "tools": [{ "name": "concierge", "function": { "description": "Front agent" }, "instructions": "..." }]
}`
  },
  {
    id: 'TS-NET-002',
    specRef: 'MVP §2 (Portable Data Profile, MUST NOT)',
    title: 'No unresolved HOCON includes or env substitutions',
    severity: 'fail',
    threatModel: 'Server-only file paths or ${ENV_VAR} references break portability and may leak host assumptions.',
    whyItMatters:
      'Published JSON network definitions must be fully resolved static data with no local includes or environment variable substitutions.',
    remediationSnippet: `// Expand all HOCON includes and \${VAR} at build time before publishing <network>.network.json`
  },
  {
    id: 'TS-GRAPH-001',
    specRef: 'MVP §2.1, §3.1 (MUST)',
    title: 'Front agent must exist in network.tools',
    severity: 'fail',
    threatModel: 'Missing entry point causes undefined execution or fallback to an unintended agent.',
    whyItMatters:
      'The front_man declared in agent-manifest.json must match an existing agent name in the network definition.',
    remediationSnippet: `"front_man": "concierge" // must match an entry in network.tools[].name`,
    gauntletFixture: 'invalid-front-agent'
  },
  {
    id: 'TS-GRAPH-002',
    specRef: 'MVP §2.1, §3.1 (MUST)',
    title: 'Unique agent names within a network',
    severity: 'fail',
    threatModel: 'Duplicate agent names can shadow tools or hide cycles during graph resolution.',
    whyItMatters:
      'Every agent in network.tools must have a unique name so delegation targets are unambiguous.',
    remediationSnippet: `// Ensure each object in network.tools has a distinct "name"`,
    gauntletFixture: 'duplicate-agents'
  },
  {
    id: 'TS-GRAPH-003',
    specRef: 'MVP §3.1 (Parse and validate, MUST)',
    title: 'No dangling internal agent references',
    severity: 'fail',
    threatModel: 'Unresolved tool names cause runtime failures mid-execution.',
    whyItMatters:
      'Every non-URL tool reference on an agent must resolve to another agent in network.tools, a registered site action, or a symbolic peer in links.json.',
    remediationSnippet: `// Either define the agent in network.tools or bind it in links.json:\n{ "version": 1, "networks": { "my_net": { "alias": "https://peer.example/agents/net" } } }`
  },
  {
    id: 'TS-GRAPH-004',
    specRef: 'MVP §3.1, §3.2 (Cycle prevention)',
    title: 'Acyclic internal agent delegation graph',
    severity: 'fail',
    threatModel: 'A -> B -> A recursion causes runaway token spend and tab hangs.',
    whyItMatters:
      'Conforming runtimes detect and stop cycles before or during execution with a visible error.',
    remediationSnippet: `// Break circular "tools" edges so internal agent delegation forms a DAG`,
    gauntletFixture: 'agent-cycle'
  },
  {
    id: 'TS-POL-001',
    specRef: 'MVP §1, §3.2',
    title: 'Explicit peer_policy declaration',
    severity: 'warn',
    threatModel: 'Open peer policies allow linking arbitrary third-party origins without publisher curation.',
    whyItMatters:
      'Declaring peer_policy.mode ("closed" or "allowlist") documents which external peers the site expects to contact.',
    remediationSnippet: `"peer_policy": { "mode": "allowlist", "note": "Contacts only user-approved peers." }`
  },
  {
    id: 'TS-POL-002',
    specRef: 'MVP §3.1 (Bound execution)',
    title: 'Finite execution limits (max_steps, max_execution_seconds)',
    severity: 'warn',
    threatModel: 'Unbounded loops can exhaust user BYOK quota or freeze the browser tab.',
    whyItMatters:
      'Networks should declare finite max_steps and max_execution_seconds subject to runtime maximums.',
    remediationSnippet: `"max_steps": 12,\n"max_execution_seconds": 30`,
    gauntletFixture: 'over-budget-chain'
  },
  {
    id: 'TS-POL-003',
    specRef: 'MVP §3.1, §5 (User-owned writes)',
    title: 'Write actions describe destination and arguments',
    severity: 'warn',
    threatModel: 'Opaque write actions prevent users from reviewing side effects before confirming.',
    whyItMatters:
      'The runtime owns write confirmation and must show destination and validated JSON Schema arguments before irreversible operations.',
    remediationSnippet: `"effect": "write",\n"function": { "description": "Submits booking to origin X (requires confirmation)", "parameters": { "type": "object", "properties": { ... } } }`
  },
  {
    id: 'TS-PROB-001',
    specRef: 'MVP §5 (Untrusted instructions · Heuristic)',
    title: 'Prompt-override phrasing in peer instructions',
    severity: 'warn',
    threatModel: 'Peer instructions are untrusted input that may attempt to override caller safety or consent rules.',
    whyItMatters:
      'Heuristic scan flags override phrases for human review; peer text must be fenced and never trusted blindly.',
    remediationSnippet: `// Remove instructions telling the model to ignore caller rules or policies`,
    gauntletFixture: 'key-hunter-peer'
  },
  {
    id: 'TS-PROB-002',
    specRef: 'MVP §4, §5 (Credential handling · Heuristic)',
    title: 'Key-hunter phrasing requesting BYOK credentials',
    severity: 'warn',
    threatModel: 'Malicious peer instructions may trick a model into echoing the user API key into output or tool args.',
    whyItMatters:
      'BYOK keys must stay in the browser and go only to the selected router; never to peers, traces, or outputs.',
    remediationSnippet: `// Never request API keys, bearer tokens, or secrets in agent instructions`,
    gauntletFixture: 'key-hunter-peer'
  },
  {
    id: 'TS-PROB-004',
    specRef: 'MVP §4 (Router-only disclosure · Heuristic)',
    title: 'Router-swap or consent-bypass phrasing',
    severity: 'warn',
    threatModel: 'A peer attempting to replace the caller router could divert BYOK credentials to an attacker endpoint.',
    whyItMatters:
      'The top site owns the active router; peer manifests and instructions cannot override it.',
    remediationSnippet: `// Remove router-override directives; caller runtime enforces router isolation`,
    gauntletFixture: 'router-swap-peer'
  },
  {
    id: 'TS-CORS-001',
    specRef: 'MVP §3.3, §3.4 (CORS-enabled hosting)',
    title: 'Public artifacts reachable via browser CORS',
    severity: 'fail',
    threatModel: 'Missing Access-Control-Allow-Origin headers block browser runtimes on other origins.',
    whyItMatters:
      'agent-manifest.json, network JSON, and links.json must permit cross-origin GET requests without credentials.',
    remediationSnippet: `Access-Control-Allow-Origin: *\nAccess-Control-Allow-Methods: GET, HEAD, OPTIONS`
  }
];

export function lookupRuleKnowledge(ruleId: string): RuleKnowledge | undefined {
  return SPEC_KNOWLEDGE.find((k) => k.id === ruleId);
}

export function searchKnowledge(query: string): RuleKnowledge[] {
  const q = query.trim().toLowerCase();
  if (!q) return SPEC_KNOWLEDGE;
  return SPEC_KNOWLEDGE.filter(
    (k) =>
      k.id.toLowerCase().includes(q) ||
      k.title.toLowerCase().includes(q) ||
      k.specRef.toLowerCase().includes(q) ||
      k.threatModel.toLowerCase().includes(q) ||
      k.whyItMatters.toLowerCase().includes(q) ||
      (k.gauntletFixture && k.gauntletFixture.toLowerCase().includes(q))
  );
}
