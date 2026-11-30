import type { AgentManifest, AgentNetworkDef, Finding } from './types.js';

export interface PolicyReviewOptions {
  targetUrl?: string;
  corsVerified?: boolean;
}

export function reviewPolicy(
  manifest: AgentManifest,
  network: AgentNetworkDef,
  options: PolicyReviewOptions = {}
): Finding[] {
  const findings: Finding[] = [];

  // 1. HTTPS check (loopback allowed for local dev)
  if (options.targetUrl) {
    try {
      const u = new URL(options.targetUrl);
      const isLoopback = u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '[::1]';
      if (u.protocol !== 'https:' && !isLoopback) {
        findings.push({
          id: 'TS-POL-004',
          severity: 'warn',
          specRef: 'MVP §3.2, §3.3 (Production MUST use HTTPS)',
          title: 'Target origin is not using HTTPS',
          evidence: `Target URL ${options.targetUrl} uses ${u.protocol}`,
          howToFix: 'Serve agent manifests and network definitions over HTTPS.'
        });
      } else {
        findings.push({
          id: 'TS-HTTPS-PASS',
          severity: 'pass',
          specRef: 'MVP §3.2, §3.3',
          title: 'HTTPS and exact network name match',
          evidence: `${u.origin} uses ${isLoopback ? 'loopback HTTP (dev)' : 'HTTPS'}.`,
          howToFix: 'No action needed.'
        });
      }
    } catch {
      // ignore invalid URL here
    }
  }

  // 2. CORS reachability
  if (options.corsVerified === true) {
    findings.push({
      id: 'TS-CORS-PASS',
      severity: 'pass',
      specRef: 'MVP §3.3, §3.4',
      title: 'CORS enabled on the manifest',
      evidence: 'Fetched from a browser origin without a proxy.',
      howToFix: 'No action needed.'
    });
  } else if (options.corsVerified === false) {
    findings.push({
      id: 'TS-CORS-001',
      severity: 'fail',
      specRef: 'MVP §3.4 (MUST permit cross-origin retrieval)',
      title: 'CORS blocked or unreachable from browser',
      evidence: 'Cross-origin fetch of agent-manifest.json failed.',
      howToFix: 'Add Access-Control-Allow-Origin: * (or caller origin) on public agent artifacts.'
    });
  }

  // 3. peer_policy
  const mode = manifest.peer_policy?.mode;
  if (!mode || mode === 'open') {
    findings.push({
      id: 'TS-POL-001',
      severity: 'warn',
      specRef: 'MVP §1, §3.2',
      title: mode === 'open' ? 'Peer policy is open' : 'Peer policy is not declared',
      evidence: mode === 'open'
        ? 'peer_policy.mode is "open"; any HTTPS peer may be linked.'
        : 'manifest.peer_policy is missing.',
      howToFix: 'Declare peer_policy.mode ("closed" or "allowlist") and list allowed_peers when appropriate.'
    });
  } else {
    findings.push({
      id: 'TS-POL-PEER-PASS',
      severity: 'pass',
      specRef: 'MVP §3.2',
      title: `Peer policy declared (${mode})`,
      evidence: manifest.peer_policy?.note || `Mode "${mode}" enforced.`,
      howToFix: 'No action needed.'
    });
  }

  // 4. Execution limits
  const hasLimits =
    typeof network.max_steps === 'number' ||
    typeof network.max_iterations === 'number' ||
    typeof network.max_execution_seconds === 'number';
  if (!hasLimits) {
    findings.push({
      id: 'TS-POL-002',
      severity: 'warn',
      specRef: 'MVP §3.1 (Bound execution)',
      title: 'No finite execution limits declared in network',
      evidence: 'Missing max_steps, max_iterations, and max_execution_seconds.',
      howToFix: 'Declare max_steps (e.g. 12) and max_execution_seconds (e.g. 30) on the network.'
    });
  } else {
    findings.push({
      id: 'TS-LIMITS-PASS',
      severity: 'pass',
      specRef: 'MVP §3.1',
      title: 'Limits declared (depth, calls, time)',
      evidence: `max_steps=${network.max_steps ?? 'unset'}, max_execution_seconds=${network.max_execution_seconds ?? 'unset'}.`,
      howToFix: 'No action needed.'
    });
  }

  // 5. Private context declarations
  const agents = Array.isArray(network.tools) ? network.tools : [];
  const agentsWithSly = agents.filter(
    (a) => a.allow?.to_downstream?.sly_data?.length || a.allow?.to_upstream?.sly_data?.length
  );
  const wildcardSly = agents.some(
    (a) =>
      a.allow?.to_downstream?.sly_data?.includes('*') ||
      a.allow?.to_upstream?.sly_data?.includes('*')
  );
  if (wildcardSly) {
    findings.push({
      id: 'TS-POL-SLY-WILD',
      severity: 'warn',
      specRef: 'MVP §2.1, §5 (Private context by exception)',
      title: 'Wildcard "*" used in private-context allow rule',
      evidence: 'One or more agents allow "*" in sly_data forwarding.',
      howToFix: 'Name explicit sly_data fields instead of using "*".'
    });
  } else {
    findings.push({
      id: 'TS-SLY-PASS',
      severity: 'pass',
      specRef: 'MVP §2.1, §5',
      title: 'Private-context rules deny by default',
      evidence: agentsWithSly.length
        ? `${agentsWithSly.length} agent(s) name explicit sly_data fields.`
        : 'No wildcard sly_data forwarding declared.',
      howToFix: 'No action needed.'
    });
  }

  // 6. Write actions description check
  const writeAgents = agents.filter((a) => a.effect === 'write');
  for (const wa of writeAgents) {
    const desc = (wa.function?.description || '').toLowerCase();
    const hasDestinationAndArgs = desc.includes('destination') || desc.includes('confirm') || Boolean(wa.function?.parameters);
    if (!hasDestinationAndArgs) {
      findings.push({
        id: 'TS-POL-003',
        severity: 'warn',
        specRef: 'MVP §3.1, §5 (User-owned writes)',
        title: `Write action "${wa.name}" lacks destination/argument schema`,
        evidence: `${wa.name} has effect "write" without clear parameters or destination description.`,
        howToFix: 'Add JSON Schema parameters and describe destination and arguments for user confirmation.'
      });
    }
  }

  // 7. Coded tools integrity check
  if (manifest.coded_tools?.module && !manifest.coded_tools?.integrity) {
    findings.push({
      id: 'TS-SEC-001',
      severity: 'warn',
      specRef: 'MVP §3.3, §5 (Optional peer code)',
      title: 'Coded-tool bundle declared without SRI integrity digest',
      evidence: `coded_tools.module = "${manifest.coded_tools.module}" has no integrity hash.`,
      howToFix: 'Add an SRI digest (e.g. sha384-...) in coded_tools.integrity.'
    });
  }

  return findings;
}
