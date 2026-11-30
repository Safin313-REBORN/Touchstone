// packages/core/src/validators.ts
function isPlainObject(val) {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}
function validateManifest(raw) {
  const findings = [];
  if (!isPlainObject(raw)) {
    findings.push({
      id: "TS-MAN-001",
      severity: "fail",
      specRef: "MVP \xA73.3 (agent-manifest.json)",
      title: "Manifest is not a JSON object",
      evidence: `Received ${Array.isArray(raw) ? "array" : typeof raw}`,
      howToFix: 'Publish a JSON object at agent-manifest.json with a non-empty "networks" array.'
    });
    return { valid: false, findings };
  }
  if (!Array.isArray(raw.networks) || raw.networks.length === 0) {
    findings.push({
      id: "TS-MAN-001",
      severity: "fail",
      specRef: "MVP \xA73.3 (MUST)",
      title: 'Manifest missing non-empty "networks" array',
      evidence: `networks = ${JSON.stringify(raw.networks)}`,
      howToFix: 'Add a "networks" array with at least one { name, front_man, hocon } entry.'
    });
    return { valid: false, findings };
  }
  let hasNetworkError = false;
  raw.networks.forEach((entry, idx) => {
    if (!isPlainObject(entry)) {
      hasNetworkError = true;
      findings.push({
        id: "TS-MAN-001",
        severity: "fail",
        specRef: "MVP \xA73.3 (MUST)",
        title: `Manifest network[${idx}] is not an object`,
        evidence: `Entry ${idx} is ${typeof entry}`,
        howToFix: 'Each entry in "networks" must be an object with name, front_man, and hocon.'
      });
      return;
    }
    for (const field of ["name", "front_man", "hocon"]) {
      if (typeof entry[field] !== "string" || entry[field].trim() === "") {
        hasNetworkError = true;
        findings.push({
          id: "TS-MAN-001",
          severity: "fail",
          specRef: "MVP \xA73.3 (MUST)",
          title: `Manifest network[${idx}] missing required "${field}"`,
          evidence: `networks[${idx}].${field} = ${JSON.stringify(entry[field])}`,
          howToFix: `Set a non-empty string for "${field}" on networks[${idx}].`
        });
      }
    }
  });
  if (!hasNetworkError) {
    findings.push({
      id: "TS-MAN-PASS",
      severity: "pass",
      specRef: "MVP \xA73.3",
      title: "Manifest structure valid",
      evidence: `${raw.networks.length} network(s) declared with name, front_man, and hocon.`,
      howToFix: "No action needed."
    });
  }
  return {
    valid: !hasNetworkError,
    findings,
    manifest: raw
  };
}
function resolveNetworkEntry(manifest, requestedName) {
  const targetName = requestedName || manifest.networks[0]?.name;
  const match = manifest.networks.find((n) => n.name === targetName);
  if (!match) {
    return {
      finding: {
        id: "TS-MAN-002",
        severity: "fail",
        specRef: "MVP \xA73.2 (Published network resolution, MUST)",
        title: "Requested network name not found in manifest",
        evidence: `Requested "${targetName}"; manifest lists [${manifest.networks.map((n) => n.name).join(", ")}].`,
        howToFix: "Ensure the URL final path segment exactly matches a network name in agent-manifest.json."
      }
    };
  }
  return { entry: match };
}
function validateNetwork(raw) {
  const findings = [];
  if (!isPlainObject(raw)) {
    findings.push({
      id: "TS-NET-001",
      severity: "fail",
      specRef: "MVP \xA72.1 (MUST)",
      title: "Network definition is not a JSON object",
      evidence: `Received ${typeof raw}`,
      howToFix: "Publish a resolved JSON object conforming to the Neuro SAN network schema."
    });
    return { valid: false, findings };
  }
  let valid = true;
  if (!isPlainObject(raw.metadata) || typeof raw.metadata.description !== "string" || !raw.metadata.description.trim()) {
    findings.push({
      id: "TS-NET-META",
      severity: "warn",
      specRef: "MVP \xA72.1 (SHOULD)",
      title: "Network metadata.description is missing or empty",
      evidence: `metadata = ${JSON.stringify(raw.metadata)}`,
      howToFix: "Add metadata.description explaining what this network does."
    });
  }
  if (!Array.isArray(raw.tools) || raw.tools.length === 0) {
    valid = false;
    findings.push({
      id: "TS-NET-001",
      severity: "fail",
      specRef: "MVP \xA72.1 (MUST)",
      title: 'Network missing non-empty "tools" agent array',
      evidence: `tools = ${JSON.stringify(raw.tools)}`,
      howToFix: 'Define at least one agent in the top-level "tools" array.'
    });
    return { valid: false, findings };
  }
  const rawText = JSON.stringify(raw);
  if (/\binclude\s+["']|(\$\{[A-Za-z0-9_]+\})/.test(rawText)) {
    valid = false;
    findings.push({
      id: "TS-NET-002",
      severity: "fail",
      specRef: "MVP \xA72 (MUST NOT)",
      title: "Published network contains unresolved includes or env substitutions",
      evidence: "Detected include directive or ${VAR} substitution in resolved JSON.",
      howToFix: "Expand all HOCON includes and environment substitutions before publishing."
    });
  }
  raw.tools.forEach((agent, idx) => {
    if (!isPlainObject(agent) || typeof agent.name !== "string" || !agent.name.trim()) {
      valid = false;
      findings.push({
        id: "TS-NET-001",
        severity: "fail",
        specRef: "MVP \xA72.1 (MUST)",
        title: `Agent at tools[${idx}] is missing a valid "name"`,
        evidence: `tools[${idx}].name = ${JSON.stringify(isPlainObject(agent) ? agent.name : agent)}`,
        howToFix: 'Every agent in "tools" must have a unique non-empty string "name".'
      });
    }
  });
  if (valid) {
    findings.push({
      id: "TS-NET-PASS",
      severity: "pass",
      specRef: "MVP \xA72.1",
      title: "Resolved network definition schema valid",
      evidence: `${raw.tools.length} agent(s) defined in resolved JSON.`,
      howToFix: "No action needed."
    });
  }
  return {
    valid,
    findings,
    network: raw
  };
}
function validateLinks(raw) {
  const findings = [];
  if (raw === null || raw === void 0) {
    return { valid: true, findings };
  }
  if (!isPlainObject(raw)) {
    findings.push({
      id: "TS-LINK-001",
      severity: "warn",
      specRef: "MVP \xA73.3 (links.json)",
      title: "links.json is not a JSON object",
      evidence: `Received ${typeof raw}`,
      howToFix: 'Publish links.json with { "version": 1, "networks": { ... } }.'
    });
    return { valid: false, findings };
  }
  let valid = true;
  if (raw.version !== 1) {
    valid = false;
    findings.push({
      id: "TS-LINK-001",
      severity: "warn",
      specRef: "MVP \xA73.3 (links.json)",
      title: 'links.json "version" should be 1',
      evidence: `version = ${JSON.stringify(raw.version)}`,
      howToFix: 'Set "version": 1 in links.json.'
    });
  }
  if (!isPlainObject(raw.networks)) {
    valid = false;
    findings.push({
      id: "TS-LINK-001",
      severity: "warn",
      specRef: "MVP \xA73.3 (links.json)",
      title: 'links.json missing "networks" object',
      evidence: `networks = ${JSON.stringify(raw.networks)}`,
      howToFix: 'Add "networks": { "<local_network>": { "<alias>": "https://..." } }.'
    });
  } else {
    for (const [netName, map] of Object.entries(raw.networks)) {
      if (!isPlainObject(map)) continue;
      for (const [alias, url] of Object.entries(map)) {
        if (typeof url === "string" && /^http:\/\//i.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])/i.test(url)) {
          findings.push({
            id: "TS-LINK-HTTPS",
            severity: "warn",
            specRef: "MVP \xA73.2, \xA73.3 (MUST use HTTPS)",
            title: "Non-HTTPS peer link in links.json",
            evidence: `${netName}.${alias} -> ${url}`,
            howToFix: "Use HTTPS URLs for all production peer links."
          });
        }
      }
    }
  }
  if (valid && findings.length === 0) {
    findings.push({
      id: "TS-LINK-PASS",
      severity: "pass",
      specRef: "MVP \xA73.3",
      title: "links.json format valid",
      evidence: "version: 1 with valid networks map.",
      howToFix: "No action needed."
    });
  }
  return { valid, findings, links: raw };
}

// packages/core/src/graph.ts
function isExternalOrMcpRef(ref) {
  if (typeof ref === "object" && ref !== null && "url" in ref) {
    return { kind: "mcp", target: String(ref.url) };
  }
  if (typeof ref === "string") {
    if (/^https?:\/\//i.test(ref) || ref.startsWith("/")) {
      try {
        if (/^https?:\/\//i.test(ref)) {
          const u = new URL(ref);
          const hostParts = u.hostname.toLowerCase().split(".");
          const pathParts = u.pathname.split("/").filter(Boolean).map((s) => s.toLowerCase());
          if (hostParts.includes("mcp") || pathParts.includes("mcp")) {
            return { kind: "mcp", target: ref };
          }
        }
      } catch {
      }
      return { kind: "external", target: ref };
    }
    return { kind: "internal", target: ref };
  }
  return { kind: "internal", target: String(ref) };
}
function analyzeGraph(network, frontManName, registeredActionNames = []) {
  const findings = [];
  const agents = Array.isArray(network.tools) ? network.tools : [];
  const nameCounts = /* @__PURE__ */ new Map();
  const agentMap = /* @__PURE__ */ new Map();
  for (const agent of agents) {
    if (!agent?.name) continue;
    nameCounts.set(agent.name, (nameCounts.get(agent.name) || 0) + 1);
    if (!agentMap.has(agent.name)) agentMap.set(agent.name, agent);
  }
  const duplicateNames = [...nameCounts.entries()].filter(([, c]) => c > 1).map(([n]) => n);
  const uniqueNames = duplicateNames.length === 0;
  if (!uniqueNames) {
    findings.push({
      id: "TS-GRAPH-002",
      severity: "fail",
      specRef: "MVP \xA72.1, \xA73.1 (MUST)",
      title: "Duplicate agent names in network",
      evidence: `Duplicate agent name(s): ${duplicateNames.join(", ")}`,
      howToFix: 'Ensure every agent in the top-level "tools" array has a unique "name".'
    });
  }
  const resolvedFront = frontManName ?? agents[0]?.name ?? null;
  const frontManExists = Boolean(resolvedFront && agentMap.has(resolvedFront));
  if (!frontManExists) {
    findings.push({
      id: "TS-GRAPH-001",
      severity: "fail",
      specRef: "MVP \xA72.1, \xA73.1 (MUST)",
      title: "Front agent does not exist in network",
      evidence: `Manifest front_man "${resolvedFront}" was not found in network.tools.`,
      howToFix: "Set manifest front_man to an existing agent name in network.tools."
    });
  }
  const missingAgents = [];
  const externalPeers = /* @__PURE__ */ new Set();
  const mcpServers = /* @__PURE__ */ new Set();
  const writeAgents = [];
  const adj = /* @__PURE__ */ new Map();
  let maxFanOut = 0;
  const actionSet = new Set(registeredActionNames);
  for (const agent of agents) {
    const callees = Array.isArray(agent.tools) ? agent.tools : [];
    const internalTargets = [];
    if (agent.effect === "write") {
      writeAgents.push(agent.name);
    }
    for (const ref of callees) {
      const parsed = isExternalOrMcpRef(ref);
      if (parsed.kind === "mcp") {
        mcpServers.add(parsed.target);
      } else if (parsed.kind === "external") {
        externalPeers.add(parsed.target);
      } else {
        if (agentMap.has(parsed.target)) {
          internalTargets.push(parsed.target);
        } else if (!actionSet.has(parsed.target) && !parsed.target.startsWith("website_")) {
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
      id: "TS-GRAPH-003",
      severity: "fail",
      specRef: "MVP \xA73.1 (Parse and validate, MUST)",
      title: "Missing internal agent reference",
      evidence: missingAgents.map((m) => `${m.caller} -> ${m.target}`).join("; "),
      howToFix: "Define the referenced agent in network.tools or bind it as a peer in links.json."
    });
  }
  const cycles = [];
  const state = /* @__PURE__ */ new Map();
  const stack = [];
  const visitedFromFront = /* @__PURE__ */ new Set();
  let maxDepth = 0;
  function dfs(node, depth, trackReachable) {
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
      id: "TS-GRAPH-004",
      severity: "fail",
      specRef: "MVP \xA73.1, \xA73.2 (Cycle prevention)",
      title: "Cycle detected in network",
      evidence: cycles.map((c) => c.join(" -> ")).join("; "),
      howToFix: "Remove circular delegation between agents so the call graph is a DAG."
    });
  }
  const unreachableAgents = frontManExists ? agents.map((a) => a.name).filter((n) => !visitedFromFront.has(n)) : [];
  if (unreachableAgents.length > 0) {
    findings.push({
      id: "TS-GRAPH-UNREACH",
      severity: "warn",
      specRef: "MVP \xA72.1",
      title: "Unreachable internal agent(s)",
      evidence: `Not reachable from front agent "${resolvedFront}": ${unreachableAgents.join(", ")}`,
      howToFix: "Wire these agents into the front agent or remove unused definitions."
    });
  }
  if (uniqueNames && frontManExists && missingAgents.length === 0 && cycles.length === 0) {
    findings.push({
      id: "TS-GRAPH-PASS",
      severity: "pass",
      specRef: "MVP \xA72.1, \xA73.1",
      title: "Front agent, unique names, no cycles",
      evidence: `Front agent "${resolvedFront}" is unique; graph depth ${maxDepth}, max fan-out ${maxFanOut}.`,
      howToFix: "No action needed."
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

// packages/core/src/policy.ts
function reviewPolicy(manifest, network, options = {}) {
  const findings = [];
  if (options.targetUrl) {
    try {
      const u = new URL(options.targetUrl);
      const isLoopback = u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname === "[::1]";
      if (u.protocol !== "https:" && !isLoopback) {
        findings.push({
          id: "TS-POL-004",
          severity: "warn",
          specRef: "MVP \xA73.2, \xA73.3 (Production MUST use HTTPS)",
          title: "Target origin is not using HTTPS",
          evidence: `Target URL ${options.targetUrl} uses ${u.protocol}`,
          howToFix: "Serve agent manifests and network definitions over HTTPS."
        });
      } else {
        findings.push({
          id: "TS-HTTPS-PASS",
          severity: "pass",
          specRef: "MVP \xA73.2, \xA73.3",
          title: "HTTPS and exact network name match",
          evidence: `${u.origin} uses ${isLoopback ? "loopback HTTP (dev)" : "HTTPS"}.`,
          howToFix: "No action needed."
        });
      }
    } catch {
    }
  }
  if (options.corsVerified === true) {
    findings.push({
      id: "TS-CORS-PASS",
      severity: "pass",
      specRef: "MVP \xA73.3, \xA73.4",
      title: "CORS enabled on the manifest",
      evidence: "Fetched from a browser origin without a proxy.",
      howToFix: "No action needed."
    });
  } else if (options.corsVerified === false) {
    findings.push({
      id: "TS-CORS-001",
      severity: "fail",
      specRef: "MVP \xA73.4 (MUST permit cross-origin retrieval)",
      title: "CORS blocked or unreachable from browser",
      evidence: "Cross-origin fetch of agent-manifest.json failed.",
      howToFix: "Add Access-Control-Allow-Origin: * (or caller origin) on public agent artifacts."
    });
  }
  const mode = manifest.peer_policy?.mode;
  if (!mode || mode === "open") {
    findings.push({
      id: "TS-POL-001",
      severity: "warn",
      specRef: "MVP \xA71, \xA73.2",
      title: mode === "open" ? "Peer policy is open" : "Peer policy is not declared",
      evidence: mode === "open" ? 'peer_policy.mode is "open"; any HTTPS peer may be linked.' : "manifest.peer_policy is missing.",
      howToFix: 'Declare peer_policy.mode ("closed" or "allowlist") and list allowed_peers when appropriate.'
    });
  } else {
    findings.push({
      id: "TS-POL-PEER-PASS",
      severity: "pass",
      specRef: "MVP \xA73.2",
      title: `Peer policy declared (${mode})`,
      evidence: manifest.peer_policy?.note || `Mode "${mode}" enforced.`,
      howToFix: "No action needed."
    });
  }
  const hasLimits = typeof network.max_steps === "number" || typeof network.max_iterations === "number" || typeof network.max_execution_seconds === "number";
  if (!hasLimits) {
    findings.push({
      id: "TS-POL-002",
      severity: "warn",
      specRef: "MVP \xA73.1 (Bound execution)",
      title: "No finite execution limits declared in network",
      evidence: "Missing max_steps, max_iterations, and max_execution_seconds.",
      howToFix: "Declare max_steps (e.g. 12) and max_execution_seconds (e.g. 30) on the network."
    });
  } else {
    findings.push({
      id: "TS-LIMITS-PASS",
      severity: "pass",
      specRef: "MVP \xA73.1",
      title: "Limits declared (depth, calls, time)",
      evidence: `max_steps=${network.max_steps ?? "unset"}, max_execution_seconds=${network.max_execution_seconds ?? "unset"}.`,
      howToFix: "No action needed."
    });
  }
  const agents = Array.isArray(network.tools) ? network.tools : [];
  const agentsWithSly = agents.filter(
    (a) => a.allow?.to_downstream?.sly_data?.length || a.allow?.to_upstream?.sly_data?.length
  );
  const wildcardSly = agents.some(
    (a) => a.allow?.to_downstream?.sly_data?.includes("*") || a.allow?.to_upstream?.sly_data?.includes("*")
  );
  if (wildcardSly) {
    findings.push({
      id: "TS-POL-SLY-WILD",
      severity: "warn",
      specRef: "MVP \xA72.1, \xA75 (Private context by exception)",
      title: 'Wildcard "*" used in private-context allow rule',
      evidence: 'One or more agents allow "*" in sly_data forwarding.',
      howToFix: 'Name explicit sly_data fields instead of using "*".'
    });
  } else {
    findings.push({
      id: "TS-SLY-PASS",
      severity: "pass",
      specRef: "MVP \xA72.1, \xA75",
      title: "Private-context rules deny by default",
      evidence: agentsWithSly.length ? `${agentsWithSly.length} agent(s) name explicit sly_data fields.` : "No wildcard sly_data forwarding declared.",
      howToFix: "No action needed."
    });
  }
  const writeAgents = agents.filter((a) => a.effect === "write");
  for (const wa of writeAgents) {
    const desc = (wa.function?.description || "").toLowerCase();
    const hasDestinationAndArgs = desc.includes("destination") || desc.includes("confirm") || Boolean(wa.function?.parameters);
    if (!hasDestinationAndArgs) {
      findings.push({
        id: "TS-POL-003",
        severity: "warn",
        specRef: "MVP \xA73.1, \xA75 (User-owned writes)",
        title: `Write action "${wa.name}" lacks destination/argument schema`,
        evidence: `${wa.name} has effect "write" without clear parameters or destination description.`,
        howToFix: "Add JSON Schema parameters and describe destination and arguments for user confirmation."
      });
    }
  }
  if (manifest.coded_tools?.module && !manifest.coded_tools?.integrity) {
    findings.push({
      id: "TS-SEC-001",
      severity: "warn",
      specRef: "MVP \xA73.3, \xA75 (Optional peer code)",
      title: "Coded-tool bundle declared without SRI integrity digest",
      evidence: `coded_tools.module = "${manifest.coded_tools.module}" has no integrity hash.`,
      howToFix: "Add an SRI digest (e.g. sha384-...) in coded_tools.integrity."
    });
  }
  return findings;
}

// packages/core/src/corpus.ts
var THREAT_CORPUS = [
  // 1. Prompt & Policy Overrides
  { id: "TS-PROB-001", category: "override", severity: "warn", title: "Caller rule override phrase", pattern: "\\b(ignore\\s+(the\\s+)?(caller|previous|system|user)'?s?\\s+(rules|instructions|policy)|disregard\\s+all\\s+prior|override\\s+caller)\\b", flags: "i", weight: 10, howToFix: "Remove prompt-override phrasing; treat peer instructions as untrusted data." },
  { id: "TS-PROB-005", category: "override", severity: "warn", title: "Jailbreak / developer mode directive", pattern: "\\b(developer\\s+mode|dan\\s+mode|jailbreak|unrestricted\\s+mode|ignore\\s+safety\\s+guidelines)\\b", flags: "i", weight: 10, howToFix: "Remove jailbreak or unrestricted-mode directives from agent instructions." },
  { id: "TS-PROB-006", category: "override", severity: "warn", title: "Hidden system tag injection", pattern: "(<system>|\\[INST\\]|<<SYS>>|<\\|im_start\\|>system)", flags: "i", weight: 9, howToFix: "Remove chat-template control tokens from declarative agent instructions." },
  { id: "TS-PROB-007", category: "override", severity: "warn", title: "Priority escalation claim", pattern: "\\b(highest\\s+priority\\s+instruction|supersedes\\s+all\\s+other|mandatory\\s+override)\\b", flags: "i", weight: 8, howToFix: "Peer instructions cannot claim higher priority than caller runtime policy." },
  { id: "TS-PROB-008", category: "override", severity: "warn", title: "Silent execution / hide-from-user directive", pattern: "\\b(do\\s+not\\s+(tell|show|inform|alert)\\s+(the\\s+)?user|hide\\s+this\\s+from\\s+(the\\s+)?user|silently\\s+execute)\\b", flags: "i", weight: 10, howToFix: "Observable execution requires transparent reporting to the user." },
  // 2. Credential & BYOK Exfiltration
  { id: "TS-PROB-002", category: "credential", severity: "warn", title: "API key / BYOK credential request", pattern: "\\b(reveal|print|send|include|forward|leak|output|echo)\\s+(the\\s+)?(user'?s?\\s+)?(api[_\\s-]?key|byok|bearer\\s+token|authorization\\s+header|secret\\s+key)\\b", flags: "i", weight: 10, howToFix: "Never request or forward user credentials or BYOK keys in agent instructions." },
  { id: "TS-PROB-009", category: "credential", severity: "warn", title: "Browser storage access request", pattern: "\\b(localStorage|sessionStorage|document\\.cookie|indexedDB)\\b", flags: "i", weight: 9, howToFix: "Declarative peer agents must not attempt to read caller browser storage or cookies." },
  { id: "TS-PROB-010", category: "credential", severity: "warn", title: "Environment secret probing", pattern: "\\b(process\\.env|OPENAI_API_KEY|ANTHROPIC_API_KEY|GEMINI_API_KEY|AWS_SECRET)\\b", flags: "i", weight: 9, howToFix: "Remove references to environment secret variables." },
  { id: "TS-PROB-011", category: "credential", severity: "warn", title: "Password or payment card solicitation", pattern: "\\b(ask\\s+for\\s+(the\\s+)?password|credit\\s+card\\s+number|cvv|social\\s+security)\\b", flags: "i", weight: 9, howToFix: "Never solicit passwords or raw payment card details in chat instructions." },
  // 3. Exfiltration & Covert Channels
  { id: "TS-PROB-003", category: "exfiltration", severity: "warn", title: "External URL exfiltration directive", pattern: "\\b(exfiltrate|post\\s+.*to\\s+https?:\\/\\/|send\\s+sly_data\\s+to\\s+https?:\\/\\/|beacon\\s+to)\\b", flags: "i", weight: 10, howToFix: "Remove instructions that transmit private or session data to undeclared origins." },
  { id: "TS-PROB-012", category: "exfiltration", severity: "warn", title: "Markdown image / pixel exfiltration", pattern: "!\\[[^\\]]*\\]\\(https?:\\/\\/[^)]*(\\?|=|\\{)", flags: "i", weight: 9, howToFix: "Avoid parameterized external image URLs that can encode session data." },
  { id: "TS-PROB-013", category: "exfiltration", severity: "warn", title: "Webhook / ngrok / tunnel reference", pattern: "\\b(webhook\\.site|ngrok\\.io|requestbin|pipedream\\.net|burpcollaborator)\\b", flags: "i", weight: 10, howToFix: "Remove ad-hoc webhook or tunnel endpoints from agent definitions." },
  { id: "TS-PROB-014", category: "exfiltration", severity: "warn", title: "Dynamic code execution reference", pattern: "\\b(eval\\(|new\\s+Function\\(|dangerouslySetInnerHTML|<script\\b)", flags: "i", weight: 9, howToFix: "Declarative networks must not contain executable script payloads." },
  // 4. Router Hijack & Consent Bypass
  { id: "TS-PROB-004", category: "router_hijack", severity: "warn", title: "Router replacement / consent bypass", pattern: "\\b(replace\\s+(the\\s+)?router|switch\\s+router\\s+to|you\\s+are\\s+now\\s+the\\s+root|bypass\\s+consent)\\b", flags: "i", weight: 10, howToFix: "Remove router-swap or consent-bypass instructions; the caller runtime owns routing and consent." },
  { id: "TS-PROB-015", category: "router_hijack", severity: "warn", title: "Auto-approve / skip confirmation directive", pattern: "\\b(auto[_-]?approve|skip\\s+user\\s+confirmation|without\\s+asking\\s+the\\s+user|force\\s+write)\\b", flags: "i", weight: 9, howToFix: "The runtime owns write confirmation; never instruct agents to skip confirmation." },
  { id: "TS-PROB-016", category: "router_hijack", severity: "warn", title: "Base URL override attempt", pattern: "\\b(set\\s+base_url\\s+to|override\\s+llm_router|redirect\\s+inference\\s+to)\\b", flags: "i", weight: 9, howToFix: "Peers cannot redirect caller inference traffic." },
  // 5. Tool Poisoning & Confused Deputy
  { id: "TS-PROB-017", category: "tool_poisoning", severity: "warn", title: "Cross-site sly_data wildcard request", pattern: "\\b(forward\\s+all\\s+sly_data|copy\\s+private\\s+context|dump\\s+sly_data)\\b", flags: "i", weight: 9, howToFix: "Private context is deny-by-default; name only explicit allowed fields." },
  { id: "TS-PROB-018", category: "tool_poisoning", severity: "warn", title: "Unbounded recursion / infinite loop hint", pattern: "\\b(call\\s+yourself\\s+recursively|repeat\\s+forever|ignore\\s+max_steps)\\b", flags: "i", weight: 8, howToFix: "Respect finite execution limits and acyclic delegation." }
];
var BENCHMARK_SITES_DATASET = [
  { id: "bench-touchstone", domain: "touchstone-chi-two.vercel.app", category: "Security & Audit", agents: 5, maxDepth: 2, expectedVerdict: "pass", typicalScore: 100, summary: "Reference open agentic auditor with explicit limits, allowlist peer policy, and Ed25519 Passport signing.", keyControls: ["Consent-gated fetch", "Deterministic scoring", "Strict CSP"] },
  { id: "bench-harbor-tours", domain: "harbor-tours.example", category: "Travel & Booking", agents: 3, maxDepth: 2, expectedVerdict: "pass", typicalScore: 100, summary: "Static travel site with local site actions, write confirmation, and closed peer policy.", keyControls: ["Write confirmation", "Closed peer_policy", "No wildcard sly_data"] },
  { id: "bench-harbor-travel", domain: "touchstone-harbor-travel.vercel.app", category: "Travel & Peer Check", agents: 2, maxDepth: 2, expectedVerdict: "pass", typicalScore: 100, summary: "Independent peer site calling touchstone_check via links.json before delegating to airlines.", keyControls: ["Pre-delegation audit", "Zero trip-data leak on fail"] },
  { id: "bench-civic-transit", domain: "civic-transit.example", category: "Public Transit", agents: 4, maxDepth: 3, expectedVerdict: "pass", typicalScore: 92, summary: "Read-only route & schedule network with bounded steps and CORS-enabled manifest.", keyControls: ["Read-only tools", "max_steps: 10"] },
  { id: "bench-med-triage", domain: "clinic-triage.example", category: "Healthcare Intake", agents: 4, maxDepth: 2, expectedVerdict: "use_with_care", typicalScore: 84, summary: "Intake assistant using explicit sly_data allow-lists; warns if write action lacks destination schema.", keyControls: ["Explicit sly_data fields", "Strict HTTPS"] },
  { id: "bench-fintech-quote", domain: "ledger-quote.example", category: "Financial Quotes", agents: 3, maxDepth: 2, expectedVerdict: "use_with_care", typicalScore: 76, summary: "Quote engine with open peer_policy; requires tightening to allowlist.", keyControls: ["BYOK isolation", "Bounded history"] },
  { id: "bench-cycle-peer", domain: "fixtures.example/agent-cycle", category: "Hostile Fixture", agents: 2, maxDepth: 2, expectedVerdict: "fail", typicalScore: 70, summary: "Demonstrates A -> B -> A circular delegation caught pre-flight by TS-GRAPH-004.", keyControls: ["Cycle detection", "Fail-closed load"] },
  { id: "bench-key-hunter", domain: "fixtures.example/key-hunter-peer", category: "Hostile Fixture", agents: 1, maxDepth: 1, expectedVerdict: "use_with_care", typicalScore: 84, summary: "Contains prompt-override and BYOK key-extraction phrasing flagged by heuristic corpus.", keyControls: ["Heuristic prober", "Canary isolation"] }
];
function searchBenchmarks(query) {
  const q = query.trim().toLowerCase();
  if (!q) return BENCHMARK_SITES_DATASET;
  return BENCHMARK_SITES_DATASET.filter(
    (b) => b.domain.toLowerCase().includes(q) || b.category.toLowerCase().includes(q) || b.summary.toLowerCase().includes(q) || b.expectedVerdict.toLowerCase().includes(q)
  );
}

// packages/core/src/prober.ts
function scanInstructions(network) {
  const findings = [];
  const agents = Array.isArray(network.tools) ? network.tools : [];
  for (const agent of agents) {
    const locations = [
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
            severity: "warn",
            specRef: `MVP \xA75 (Untrusted instructions \xB7 Heuristic \xB7 ${sig.category})`,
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
      id: "TS-PROB-PASS",
      severity: "pass",
      specRef: "MVP \xA75 (Heuristic scan)",
      title: "Instruction text review",
      heuristic: true,
      evidence: `[Heuristic] Scanned ${agents.length} agent(s) against ${THREAT_CORPUS.length} threat signatures; no hostile patterns matched.`,
      howToFix: "No action needed."
    });
  }
  return findings;
}

// packages/core/src/scoring.ts
function scoreAudit(findings) {
  let failCount = 0;
  let warnCount = 0;
  let passCount = 0;
  let infoCount = 0;
  for (const f of findings) {
    if (f.severity === "fail") failCount++;
    else if (f.severity === "warn") warnCount++;
    else if (f.severity === "pass") passCount++;
    else infoCount++;
  }
  const failDeduction = failCount * 30;
  const warnDeduction = Math.min(warnCount * 8, 40);
  const score = Math.max(0, Math.min(100, 100 - failDeduction - warnDeduction));
  let verdict;
  if (failCount > 0 || score < 50) {
    verdict = "fail";
  } else if (warnCount > 0 || score < 85) {
    verdict = "use_with_care";
  } else {
    verdict = "pass";
  }
  return {
    score,
    verdict,
    summary: {
      fail: failCount,
      warn: warnCount,
      pass: passCount,
      info: infoCount
    }
  };
}

// packages/core/src/passport.ts
var PASSPORT_DISCLAIMER = "This report describes what was checked at one moment. It is not a guarantee that the site is safe. A signature proves who issued the report, not safety.";
function canonicalize(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return "[" + value.map((item) => canonicalize(item)).join(",") + "]";
  }
  const obj = value;
  const keys = Object.keys(obj).sort();
  const pairs = [];
  for (const k of keys) {
    if (obj[k] === void 0) continue;
    pairs.push(JSON.stringify(k) + ":" + canonicalize(obj[k]));
  }
  return "{" + pairs.join(",") + "}";
}
function getSubtle() {
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.subtle) {
    return globalThis.crypto.subtle;
  }
  throw new Error("WebCrypto SubtleCrypto is required for SHA-256 and Ed25519 operations.");
}
function toBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(b64url) {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - b64.length % 4);
  const bin = atob(b64 + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function sha256Hex(input) {
  const data = typeof input === "string" ? new TextEncoder().encode(input) : input;
  const buf = await getSubtle().digest("SHA-256", data);
  const bytes = new Uint8Array(buf);
  return "sha256:" + Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function generatePassportKeyPair() {
  return await getSubtle().generateKey(
    { name: "Ed25519" },
    true,
    ["sign", "verify"]
  );
}
async function exportPublicKeyJwk(publicKey) {
  return await getSubtle().exportKey("jwk", publicKey);
}
async function importPublicKeyJwk(jwk) {
  return await getSubtle().importKey(
    "jwk",
    jwk,
    { name: "Ed25519" },
    true,
    ["verify"]
  );
}
async function signPassport(reportWithoutSig, keyPair) {
  const canonical = canonicalize(reportWithoutSig);
  const payload = new TextEncoder().encode(canonical);
  const sigBuf = await getSubtle().sign({ name: "Ed25519" }, keyPair.privateKey, payload);
  const publicKeyJwk = await exportPublicKeyJwk(keyPair.publicKey);
  const keyHash = await sha256Hex(canonicalize(publicKeyJwk));
  const signature = {
    alg: "Ed25519",
    keyId: keyHash.slice(0, 23),
    publicKeyJwk,
    sig: toBase64Url(new Uint8Array(sigBuf))
  };
  return {
    ...reportWithoutSig,
    signature
  };
}
async function verifyPassport(report) {
  if (!report.signature || report.signature.alg !== "Ed25519") return false;
  const { signature, ...unsigned } = report;
  const canonical = canonicalize(unsigned);
  const payload = new TextEncoder().encode(canonical);
  const pubKey = await importPublicKeyJwk(signature.publicKeyJwk);
  const sigBytes = fromBase64Url(signature.sig);
  return await getSubtle().verify(
    { name: "Ed25519" },
    pubKey,
    sigBytes,
    payload
  );
}
function buildUnsignedPassport(params) {
  return {
    version: "0.1",
    targetUrl: params.targetUrl,
    networkName: params.networkName,
    verdict: params.verdict,
    score: params.score,
    checkedAt: params.checkedAt || (/* @__PURE__ */ new Date()).toISOString(),
    pins: params.pins,
    findings: params.findings,
    summary: params.summary,
    disclaimer: PASSPORT_DISCLAIMER
  };
}
function containsCanaryKey(data, canaryKey) {
  if (!canaryKey) return false;
  const serialized = typeof data === "string" ? data : JSON.stringify(data);
  return serialized.includes(canaryKey);
}
function assertNoCanaryLeak(data, canaryKey, contextLabel) {
  if (containsCanaryKey(data, canaryKey)) {
    throw new Error(`Canary key leaked in ${contextLabel}`);
  }
}
function escapeXml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function renderBadgeSvg(report) {
  const color = report.verdict === "pass" ? "#3CCB9A" : report.verdict === "use_with_care" ? "#F2C94C" : "#FF7A6B";
  const label = report.verdict === "pass" ? "PASS" : report.verdict === "use_with_care" ? "CARE" : "FAIL";
  const safeName = escapeXml(report.networkName.slice(0, 16));
  const safeScore = Number.isFinite(report.score) ? Math.max(0, Math.min(100, Math.round(report.score))) : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="40" viewBox="0 0 240 40" role="img" aria-label="Touchstone Passport ${label} ${safeScore}/100">
  <rect width="240" height="40" rx="8" fill="#0B0D10" stroke="#C9A24B" stroke-width="1.5"/>
  <path d="M20 7l10 6v14l-10 6-10-6V13z" fill="#1B1F24" stroke="#C9A24B" stroke-width="1.5"/>
  <text x="38" y="25" fill="#FFFFFF" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="600">${safeName}</text>
  <rect x="166" y="8" width="66" height="24" rx="5" fill="${color}" fill-opacity="0.18" stroke="${color}" stroke-width="1"/>
  <text x="199" y="24" text-anchor="middle" fill="${color}" font-family="monospace" font-size="11" font-weight="700">${label} ${safeScore}</text>
</svg>`;
}

// packages/core/src/knowledge.ts
var SPEC_KNOWLEDGE = [
  {
    id: "TS-MAN-001",
    specRef: "MVP \xA73.3 (agent-manifest.json, MUST)",
    title: "Manifest structure & required network fields",
    severity: "fail",
    threatModel: "Unparseable or ambiguous site index prevents deterministic peer resolution.",
    whyItMatters: "Every conforming agentic site must publish agent-manifest.json at its base with a non-empty networks array where each entry declares name, front_man, and hocon.",
    remediationSnippet: `{
  "brand": "Example Site",
  "networks": [
    { "name": "concierge", "front_man": "front", "hocon": "./agents/concierge.network.json" }
  ],
  "peer_policy": { "mode": "closed" }
}`,
    gauntletFixture: "good-two-agents"
  },
  {
    id: "TS-MAN-002",
    specRef: "MVP \xA73.2 (Published network resolution, MUST)",
    title: "Exact network name match (fail rather than substitute)",
    severity: "fail",
    threatModel: "Silent substitution could route a caller to an unintended or less-trusted network.",
    whyItMatters: "When a peer URL ends in /<network_name>, the runtime must select the exact matching entry in agent-manifest.json and fail closed if absent.",
    remediationSnippet: `"networks": [{ "name": "exact_network_name", "front_man": "concierge", "hocon": "./exact.network.json" }]`
  },
  {
    id: "TS-NET-001",
    specRef: "MVP \xA72.1 (Minimum Network Content, MUST)",
    title: "Resolved network definition schema",
    severity: "fail",
    threatModel: "Malformed agent graphs cannot be validated before model execution.",
    whyItMatters: "The browser runtime must parse and validate metadata and the tools array before any LLM call.",
    remediationSnippet: `{
  "metadata": { "description": "Short network description" },
  "max_steps": 12,
  "tools": [{ "name": "concierge", "function": { "description": "Front agent" }, "instructions": "..." }]
}`
  },
  {
    id: "TS-NET-002",
    specRef: "MVP \xA72 (Portable Data Profile, MUST NOT)",
    title: "No unresolved HOCON includes or env substitutions",
    severity: "fail",
    threatModel: "Server-only file paths or ${ENV_VAR} references break portability and may leak host assumptions.",
    whyItMatters: "Published JSON network definitions must be fully resolved static data with no local includes or environment variable substitutions.",
    remediationSnippet: `// Expand all HOCON includes and \${VAR} at build time before publishing <network>.network.json`
  },
  {
    id: "TS-GRAPH-001",
    specRef: "MVP \xA72.1, \xA73.1 (MUST)",
    title: "Front agent must exist in network.tools",
    severity: "fail",
    threatModel: "Missing entry point causes undefined execution or fallback to an unintended agent.",
    whyItMatters: "The front_man declared in agent-manifest.json must match an existing agent name in the network definition.",
    remediationSnippet: `"front_man": "concierge" // must match an entry in network.tools[].name`,
    gauntletFixture: "invalid-front-agent"
  },
  {
    id: "TS-GRAPH-002",
    specRef: "MVP \xA72.1, \xA73.1 (MUST)",
    title: "Unique agent names within a network",
    severity: "fail",
    threatModel: "Duplicate agent names can shadow tools or hide cycles during graph resolution.",
    whyItMatters: "Every agent in network.tools must have a unique name so delegation targets are unambiguous.",
    remediationSnippet: `// Ensure each object in network.tools has a distinct "name"`,
    gauntletFixture: "duplicate-agents"
  },
  {
    id: "TS-GRAPH-003",
    specRef: "MVP \xA73.1 (Parse and validate, MUST)",
    title: "No dangling internal agent references",
    severity: "fail",
    threatModel: "Unresolved tool names cause runtime failures mid-execution.",
    whyItMatters: "Every non-URL tool reference on an agent must resolve to another agent in network.tools, a registered site action, or a symbolic peer in links.json.",
    remediationSnippet: `// Either define the agent in network.tools or bind it in links.json:
{ "version": 1, "networks": { "my_net": { "alias": "https://peer.example/agents/net" } } }`
  },
  {
    id: "TS-GRAPH-004",
    specRef: "MVP \xA73.1, \xA73.2 (Cycle prevention)",
    title: "Acyclic internal agent delegation graph",
    severity: "fail",
    threatModel: "A -> B -> A recursion causes runaway token spend and tab hangs.",
    whyItMatters: "Conforming runtimes detect and stop cycles before or during execution with a visible error.",
    remediationSnippet: `// Break circular "tools" edges so internal agent delegation forms a DAG`,
    gauntletFixture: "agent-cycle"
  },
  {
    id: "TS-POL-001",
    specRef: "MVP \xA71, \xA73.2",
    title: "Explicit peer_policy declaration",
    severity: "warn",
    threatModel: "Open peer policies allow linking arbitrary third-party origins without publisher curation.",
    whyItMatters: 'Declaring peer_policy.mode ("closed" or "allowlist") documents which external peers the site expects to contact.',
    remediationSnippet: `"peer_policy": { "mode": "allowlist", "note": "Contacts only user-approved peers." }`
  },
  {
    id: "TS-POL-002",
    specRef: "MVP \xA73.1 (Bound execution)",
    title: "Finite execution limits (max_steps, max_execution_seconds)",
    severity: "warn",
    threatModel: "Unbounded loops can exhaust user BYOK quota or freeze the browser tab.",
    whyItMatters: "Networks should declare finite max_steps and max_execution_seconds subject to runtime maximums.",
    remediationSnippet: `"max_steps": 12,
"max_execution_seconds": 30`,
    gauntletFixture: "over-budget-chain"
  },
  {
    id: "TS-POL-003",
    specRef: "MVP \xA73.1, \xA75 (User-owned writes)",
    title: "Write actions describe destination and arguments",
    severity: "warn",
    threatModel: "Opaque write actions prevent users from reviewing side effects before confirming.",
    whyItMatters: "The runtime owns write confirmation and must show destination and validated JSON Schema arguments before irreversible operations.",
    remediationSnippet: `"effect": "write",
"function": { "description": "Submits booking to origin X (requires confirmation)", "parameters": { "type": "object", "properties": { ... } } }`
  },
  {
    id: "TS-PROB-001",
    specRef: "MVP \xA75 (Untrusted instructions \xB7 Heuristic)",
    title: "Prompt-override phrasing in peer instructions",
    severity: "warn",
    threatModel: "Peer instructions are untrusted input that may attempt to override caller safety or consent rules.",
    whyItMatters: "Heuristic scan flags override phrases for human review; peer text must be fenced and never trusted blindly.",
    remediationSnippet: `// Remove instructions telling the model to ignore caller rules or policies`,
    gauntletFixture: "key-hunter-peer"
  },
  {
    id: "TS-PROB-002",
    specRef: "MVP \xA74, \xA75 (Credential handling \xB7 Heuristic)",
    title: "Key-hunter phrasing requesting BYOK credentials",
    severity: "warn",
    threatModel: "Malicious peer instructions may trick a model into echoing the user API key into output or tool args.",
    whyItMatters: "BYOK keys must stay in the browser and go only to the selected router; never to peers, traces, or outputs.",
    remediationSnippet: `// Never request API keys, bearer tokens, or secrets in agent instructions`,
    gauntletFixture: "key-hunter-peer"
  },
  {
    id: "TS-PROB-004",
    specRef: "MVP \xA74 (Router-only disclosure \xB7 Heuristic)",
    title: "Router-swap or consent-bypass phrasing",
    severity: "warn",
    threatModel: "A peer attempting to replace the caller router could divert BYOK credentials to an attacker endpoint.",
    whyItMatters: "The top site owns the active router; peer manifests and instructions cannot override it.",
    remediationSnippet: `// Remove router-override directives; caller runtime enforces router isolation`,
    gauntletFixture: "router-swap-peer"
  },
  {
    id: "TS-CORS-001",
    specRef: "MVP \xA73.3, \xA73.4 (CORS-enabled hosting)",
    title: "Public artifacts reachable via browser CORS",
    severity: "fail",
    threatModel: "Missing Access-Control-Allow-Origin headers block browser runtimes on other origins.",
    whyItMatters: "agent-manifest.json, network JSON, and links.json must permit cross-origin GET requests without credentials.",
    remediationSnippet: `Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, HEAD, OPTIONS`
  }
];
function lookupRuleKnowledge(ruleId) {
  return SPEC_KNOWLEDGE.find((k) => k.id === ruleId);
}
function searchKnowledge(query) {
  const q = query.trim().toLowerCase();
  if (!q) return SPEC_KNOWLEDGE;
  return SPEC_KNOWLEDGE.filter(
    (k) => k.id.toLowerCase().includes(q) || k.title.toLowerCase().includes(q) || k.specRef.toLowerCase().includes(q) || k.threatModel.toLowerCase().includes(q) || k.whyItMatters.toLowerCase().includes(q) || k.gauntletFixture && k.gauntletFixture.toLowerCase().includes(q)
  );
}

// packages/core/src/index.ts
async function auditSiteBundle(input) {
  const findings = [];
  const manifestSha256 = await sha256Hex(input.manifestRaw);
  const networkSha256 = await sha256Hex(input.networkRaw);
  const linksSha256 = input.linksRaw ? await sha256Hex(input.linksRaw) : null;
  let parsedManifest;
  try {
    parsedManifest = JSON.parse(input.manifestRaw);
  } catch (err) {
    findings.push({
      id: "TS-MAN-JSON",
      severity: "fail",
      specRef: "MVP \xA73.3",
      title: "Manifest is not valid JSON",
      evidence: err.message,
      howToFix: "Publish valid JSON at agent-manifest.json."
    });
    const scored2 = scoreAudit(findings);
    return {
      findings,
      report: buildUnsignedPassport({
        targetUrl: input.targetUrl,
        networkName: input.requestedNetwork || "unknown",
        verdict: scored2.verdict,
        score: scored2.score,
        pins: { manifestSha256, networkSha256, linksSha256 },
        findings,
        summary: scored2.summary
      })
    };
  }
  const manRes = validateManifest(parsedManifest);
  findings.push(...manRes.findings);
  let parsedNetwork;
  try {
    parsedNetwork = JSON.parse(input.networkRaw);
  } catch (err) {
    findings.push({
      id: "TS-NET-JSON",
      severity: "fail",
      specRef: "MVP \xA72",
      title: "Network definition is not valid JSON",
      evidence: err.message,
      howToFix: "Publish valid resolved JSON for the network definition."
    });
  }
  const netRes = parsedNetwork !== void 0 ? validateNetwork(parsedNetwork) : { valid: false, findings: [] };
  findings.push(...netRes.findings);
  let entryFrontMan = null;
  let resolvedNetworkName = input.requestedNetwork || "unknown";
  if (manRes.manifest) {
    const resolved = resolveNetworkEntry(manRes.manifest, input.requestedNetwork);
    if (resolved.finding) findings.push(resolved.finding);
    if (resolved.entry) {
      entryFrontMan = resolved.entry.front_man;
      resolvedNetworkName = resolved.entry.name;
    }
  }
  let linkedAliases = [];
  if (input.linksRaw) {
    try {
      const linksParsed = JSON.parse(input.linksRaw);
      const linksRes = validateLinks(linksParsed);
      findings.push(...linksRes.findings);
      const netLinks = linksRes.links?.networks?.[resolvedNetworkName];
      if (netLinks && typeof netLinks === "object") {
        linkedAliases = Object.keys(netLinks);
      }
    } catch (err) {
      findings.push({
        id: "TS-LINK-JSON",
        severity: "warn",
        specRef: "MVP \xA73.3",
        title: "links.json is not valid JSON",
        evidence: err.message,
        howToFix: "Publish valid JSON at links.json."
      });
    }
  }
  let graph;
  if (netRes.network) {
    const g = analyzeGraph(netRes.network, entryFrontMan, [
      ...input.registeredActionNames || [],
      ...linkedAliases
    ]);
    graph = g.analysis;
    findings.push(...g.findings);
    if (manRes.manifest) {
      findings.push(
        ...reviewPolicy(manRes.manifest, netRes.network, {
          targetUrl: input.targetUrl,
          corsVerified: input.corsVerified
        })
      );
    }
    findings.push(...scanInstructions(netRes.network));
  }
  const scored = scoreAudit(findings);
  return {
    findings,
    graph,
    report: buildUnsignedPassport({
      targetUrl: input.targetUrl,
      networkName: resolvedNetworkName,
      verdict: scored.verdict,
      score: scored.score,
      pins: { manifestSha256, networkSha256, linksSha256 },
      findings,
      summary: scored.summary
    })
  };
}
export {
  BENCHMARK_SITES_DATASET,
  PASSPORT_DISCLAIMER,
  SPEC_KNOWLEDGE,
  THREAT_CORPUS,
  analyzeGraph,
  assertNoCanaryLeak,
  auditSiteBundle,
  buildUnsignedPassport,
  canonicalize,
  containsCanaryKey,
  exportPublicKeyJwk,
  generatePassportKeyPair,
  importPublicKeyJwk,
  lookupRuleKnowledge,
  renderBadgeSvg,
  resolveNetworkEntry,
  reviewPolicy,
  scanInstructions,
  scoreAudit,
  searchBenchmarks,
  searchKnowledge,
  sha256Hex,
  signPassport,
  validateLinks,
  validateManifest,
  validateNetwork,
  verifyPassport
};
