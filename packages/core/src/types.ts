export type Severity = 'fail' | 'warn' | 'info' | 'pass';
export type Verdict = 'pass' | 'use_with_care' | 'fail';

export interface Finding {
  id: string;
  severity: Severity;
  specRef: string;
  title: string;
  evidence: string;
  howToFix: string;
  heuristic?: boolean;
}

export interface ManifestNetworkEntry {
  name: string;
  front_man: string;
  hocon: string;
  description?: string;
  tags?: string[];
  sample_queries?: string[];
}

export interface AgentManifest {
  brand?: string;
  networks: ManifestNetworkEntry[];
  llm_router?: {
    base_url?: string;
    mock?: boolean;
    byok_router?: string;
  };
  allowed_peers?: string[];
  peer_policy?: {
    mode?: 'closed' | 'open' | 'allowlist' | string;
    deny_origins?: string[];
    note?: string;
  };
  deployment?: {
    mode?: string;
    self_contained_runtime?: boolean;
    browser_mock?: boolean;
    direct_byok?: boolean;
  };
  actions?: {
    version?: number;
    module?: string;
    bridge?: string;
    agentTools?: string[];
    [key: string]: unknown;
  };
  coded_tools?: {
    module?: string;
    integrity?: string;
  };
  [key: string]: unknown;
}

export interface McpToolRef {
  url: string;
  tools?: string[];
}

export interface AgentSpec {
  name: string;
  function?: {
    description?: string;
    parameters?: Record<string, unknown>;
  };
  instructions?: string;
  tools?: Array<string | McpToolRef>;
  allow?: {
    to_downstream?: { sly_data?: string[] };
    to_upstream?: { sly_data?: string[] };
  };
  output_schema?: Record<string, unknown>;
  effect?: 'read' | 'write' | string;
  [key: string]: unknown;
}

export interface AgentNetworkDef {
  metadata?: {
    description?: string;
    sample_queries?: string[];
  };
  llm_config?: {
    model_name?: string;
  };
  max_steps?: number;
  max_iterations?: number;
  max_execution_seconds?: number;
  max_attempts?: number;
  tools: AgentSpec[];
  [key: string]: unknown;
}

export interface LinksMap {
  version: number;
  networks: Record<string, Record<string, string>>;
}

export interface GraphAnalysis {
  frontMan: string | null;
  frontManExists: boolean;
  uniqueNames: boolean;
  duplicateNames: string[];
  missingAgents: Array<{ caller: string; target: string }>;
  cycles: string[][];
  unreachableAgents: string[];
  maxDepth: number;
  maxFanOut: number;
  externalPeers: string[];
  mcpServers: string[];
  writeAgents: string[];
}

export interface PassportPins {
  manifestSha256: string;
  networkSha256: string;
  linksSha256: string | null;
}

export interface PassportSignature {
  alg: 'Ed25519';
  keyId: string;
  publicKeyJwk: JsonWebKey;
  sig: string;
}

export interface PassportReport {
  version: '0.1';
  targetUrl: string;
  networkName: string;
  verdict: Verdict;
  score: number;
  checkedAt: string;
  pins: PassportPins;
  findings: Finding[];
  summary: {
    fail: number;
    warn: number;
    pass: number;
    info: number;
  };
  disclaimer: string;
  signature?: PassportSignature;
}
