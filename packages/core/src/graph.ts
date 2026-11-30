import type { AgentNetworkDef, Finding, GraphAnalysis } from './types.js';

function isExternalOrMcpRef(ref: unknown): { kind: 'external' | 'mcp' | 'internal'; target: string } {
  if (typeof ref === 'object' && ref !== null && 'url' in ref) {
    return { kind: 'mcp', target: String((ref as { url: unknown }).url) };
  }
  if (typeof ref === 'string') {
    if (/^https?:\/\//i.test(ref) || ref.startsWith('/')) {
      try {
        if (/^https?:\/\//i.test(ref)) {
          const u = new URL(ref);
          const hostParts = u.hostname.toLowerCase().split('.');
          const pathParts = u.pathname.split('/').filter(Boolean).map((s) => s.toLowerCase());
          if (hostParts.includes('mcp') || pathParts.includes('mcp')) {
            return { kind: 'mcp', target: ref };
          }
        }
      } catch {
        // fall through as external
      }
      return { kind: 'external', target: ref };
    }
    return { kind: 'internal', target: ref };
  }
  return { kind: 'internal', target: String(ref) };
}

export function analyzeGraph(
  network: AgentNetworkDef,
  frontManName?: string | null,
  registeredActionNames: string[] = []
): { analysis: GraphAnalysis; findings: Finding[] } {
  const findings: Finding[] = [];
  const agents = Array.isArray(network.tools) ? network.tools : [];
  const nameCounts = new Map<string, number>();
  const agentMap = new Map<string, (typeof agents)[number]>();

  for (const agent of agents) {
    if (!agent?.name) continue;
    nameCounts.set(agent.name, (nameCounts.get(agent.name) || 0) + 1);
    if (!agentMap.has(agent.name)) agentMap.set(agent.name, agent);
  }

  const duplicateNames = [...nameCounts.entries()].filter(([, c]) => c > 1).map(([n]) => n);
  const uniqueNames = duplicateNames.length === 0;
  if (!uniqueNames) {
    findings.push({
      id: 'TS-GRAPH-002',
      severity: 'fail',
      specRef: 'MVP §2.1, §3.1 (MUST)',
      title: 'Duplicate agent names in network',
      evidence: `Duplicate agent name(s): ${duplicateNames.join(', ')}`,
      howToFix: 'Ensure every agent in the top-level "tools" array has a unique "name".'
    });
  }

  const resolvedFront = frontManName ?? agents[0]?.name ?? null;
  const frontManExists = Boolean(resolvedFront && agentMap.has(resolvedFront));
  if (!frontManExists) {
    findings.push({
      id: 'TS-GRAPH-001',
      severity: 'fail',
      specRef: 'MVP §2.1, §3.1 (MUST)',
      title: 'Front agent does not exist in network',
      evidence: `Manifest front_man "${resolvedFront}" was not found in network.tools.`,
      howToFix: 'Set manifest front_man to an existing agent name in network.tools.'
    });
  }

  const missingAgents: Array<{ caller: string; target: string }> = [];
  const externalPeers = new Set<string>();
  const mcpServers = new Set<string>();
  const writeAgents: string[] = [];
  const adj = new Map<string, string[]>();
  let maxFanOut = 0;

  const actionSet = new Set(registeredActionNames);

  for (const agent of agents) {
    const callees = Array.isArray(agent.tools) ? agent.tools : [];
    const internalTargets: string[] = [];

    if (agent.effect === 'write') {
      writeAgents.push(agent.name);
    }

    for (const ref of callees) {
      const parsed = isExternalOrMcpRef(ref);
      if (parsed.kind === 'mcp') {
        mcpServers.add(parsed.target);
      } else if (parsed.kind === 'external') {
        externalPeers.add(parsed.target);
      } else {
        if (agentMap.has(parsed.target)) {
          internalTargets.push(parsed.target);
        } else if (!actionSet.has(parsed.target) && !parsed.target.startsWith('website_')) {
          // Could be a symbolic peer link or missing internal agent; flag if not resolved
          missingAgents.push({ caller: agent.name, target: parsed.target });
        }
      }
    }

    maxFanOut = Math.max(maxFanOut, callees.length);
    const existing = adj.get(agent.name) || [];
    adj.set(agent.name, [...existing, ...internalTargets]);
  }

  if (missingAgents.length > 0) {
    findings.push({
      id: 'TS-GRAPH-003',
      severity: 'fail',
      specRef: 'MVP §3.1 (Parse and validate, MUST)',
      title: 'Missing internal agent reference',
      evidence: missingAgents.map((m) => `${m.caller} -> ${m.target}`).join('; '),
      howToFix: 'Define the referenced agent in network.tools or bind it as a peer in links.json.'
    });
  }

  // Cycle detection + max depth via DFS
  const cycles: string[][] = [];
  const state = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
  const stack: string[] = [];
  const visitedFromFront = new Set<string>();
  let maxDepth = 0;

  function dfs(node: string, depth: number, trackReachable: boolean) {
    if (trackReachable) visitedFromFront.add(node);
    maxDepth = Math.max(maxDepth, depth);
    state.set(node, 1);
    stack.push(node);

    for (const next of adj.get(node) || []) {
      const nextState = state.get(next) || 0;
      if (nextState === 1) {
        const idx = stack.indexOf(next);
        cycles.push([...stack.slice(idx), next]);
      } else if (nextState === 0) {
        dfs(next, depth + 1, trackReachable);
      } else if (trackReachable) {
        visitedFromFront.add(next);
      }
    }

    stack.pop();
    state.set(node, 2);
  }

  if (frontManExists && resolvedFront) {
    dfs(resolvedFront, 1, true);
  }
  for (const agent of agents) {
    if ((state.get(agent.name) || 0) === 0) {
      dfs(agent.name, 1, false);
    }
  }

  if (cycles.length > 0) {
    findings.push({
      id: 'TS-GRAPH-004',
      severity: 'fail',
      specRef: 'MVP §3.1, §3.2 (Cycle prevention)',
      title: 'Cycle detected in network',
      evidence: cycles.map((c) => c.join(' -> ')).join('; '),
      howToFix: 'Remove circular delegation between agents so the call graph is a DAG.'
    });
  }

  const unreachableAgents = frontManExists
    ? agents.map((a) => a.name).filter((n) => !visitedFromFront.has(n))
    : [];

  if (unreachableAgents.length > 0) {
    findings.push({
      id: 'TS-GRAPH-UNREACH',
      severity: 'warn',
      specRef: 'MVP §2.1',
      title: 'Unreachable internal agent(s)',
      evidence: `Not reachable from front agent "${resolvedFront}": ${unreachableAgents.join(', ')}`,
      howToFix: 'Wire these agents into the front agent or remove unused definitions.'
    });
  }

  if (uniqueNames && frontManExists && missingAgents.length === 0 && cycles.length === 0) {
    findings.push({
      id: 'TS-GRAPH-PASS',
      severity: 'pass',
      specRef: 'MVP §2.1, §3.1',
      title: 'Front agent, unique names, no cycles',
      evidence: `Front agent "${resolvedFront}" is unique; graph depth ${maxDepth}, max fan-out ${maxFanOut}.`,
      howToFix: 'No action needed.'
    });
  }

  return {
    analysis: {
      frontMan: resolvedFront,
      frontManExists,
      uniqueNames,
      duplicateNames,
      missingAgents,
      cycles,
      unreachableAgents,
      maxDepth,
      maxFanOut,
      externalPeers: [...externalPeers],
      mcpServers: [...mcpServers],
      writeAgents
    },
    findings
  };
}
