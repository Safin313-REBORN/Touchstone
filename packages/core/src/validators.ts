import type { AgentManifest, AgentNetworkDef, Finding, LinksMap, ManifestNetworkEntry } from './types.js';

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function validateManifest(raw: unknown): { valid: boolean; findings: Finding[]; manifest?: AgentManifest } {
  const findings: Finding[] = [];

  if (!isPlainObject(raw)) {
    findings.push({
      id: 'TS-MAN-001',
      severity: 'fail',
      specRef: 'MVP §3.3 (agent-manifest.json)',
      title: 'Manifest is not a JSON object',
      evidence: `Received ${Array.isArray(raw) ? 'array' : typeof raw}`,
      howToFix: 'Publish a JSON object at agent-manifest.json with a non-empty "networks" array.'
    });
    return { valid: false, findings };
  }

  if (!Array.isArray(raw.networks) || raw.networks.length === 0) {
    findings.push({
      id: 'TS-MAN-001',
      severity: 'fail',
      specRef: 'MVP §3.3 (MUST)',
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
        id: 'TS-MAN-001',
        severity: 'fail',
        specRef: 'MVP §3.3 (MUST)',
        title: `Manifest network[${idx}] is not an object`,
        evidence: `Entry ${idx} is ${typeof entry}`,
        howToFix: 'Each entry in "networks" must be an object with name, front_man, and hocon.'
      });
      return;
    }
    for (const field of ['name', 'front_man', 'hocon'] as const) {
      if (typeof entry[field] !== 'string' || entry[field].trim() === '') {
        hasNetworkError = true;
        findings.push({
          id: 'TS-MAN-001',
          severity: 'fail',
          specRef: 'MVP §3.3 (MUST)',
          title: `Manifest network[${idx}] missing required "${field}"`,
          evidence: `networks[${idx}].${field} = ${JSON.stringify(entry[field])}`,
          howToFix: `Set a non-empty string for "${field}" on networks[${idx}].`
        });
      }
    }
  });

  if (!hasNetworkError) {
    findings.push({
      id: 'TS-MAN-PASS',
      severity: 'pass',
      specRef: 'MVP §3.3',
      title: 'Manifest structure valid',
      evidence: `${raw.networks.length} network(s) declared with name, front_man, and hocon.`,
      howToFix: 'No action needed.'
    });
  }

  return {
    valid: !hasNetworkError,
    findings,
    manifest: raw as AgentManifest
  };
}

export function resolveNetworkEntry(
  manifest: AgentManifest,
  requestedName?: string
): { entry?: ManifestNetworkEntry; finding?: Finding } {
  const targetName = requestedName || manifest.networks[0]?.name;
  const match = manifest.networks.find((n) => n.name === targetName);
  if (!match) {
    return {
      finding: {
        id: 'TS-MAN-002',
        severity: 'fail',
        specRef: 'MVP §3.2 (Published network resolution, MUST)',
        title: 'Requested network name not found in manifest',
        evidence: `Requested "${targetName}"; manifest lists [${manifest.networks.map((n) => n.name).join(', ')}].`,
        howToFix: 'Ensure the URL final path segment exactly matches a network name in agent-manifest.json.'
      }
    };
  }
  return { entry: match };
}

export function validateNetwork(raw: unknown): { valid: boolean; findings: Finding[]; network?: AgentNetworkDef } {
  const findings: Finding[] = [];

  if (!isPlainObject(raw)) {
    findings.push({
      id: 'TS-NET-001',
      severity: 'fail',
      specRef: 'MVP §2.1 (MUST)',
      title: 'Network definition is not a JSON object',
      evidence: `Received ${typeof raw}`,
      howToFix: 'Publish a resolved JSON object conforming to the Neuro SAN network schema.'
    });
    return { valid: false, findings };
  }

  let valid = true;

  if (!isPlainObject(raw.metadata) || typeof raw.metadata.description !== 'string' || !raw.metadata.description.trim()) {
    findings.push({
      id: 'TS-NET-META',
      severity: 'warn',
      specRef: 'MVP §2.1 (SHOULD)',
      title: 'Network metadata.description is missing or empty',
      evidence: `metadata = ${JSON.stringify(raw.metadata)}`,
      howToFix: 'Add metadata.description explaining what this network does.'
    });
  }

  if (!Array.isArray(raw.tools) || raw.tools.length === 0) {
    valid = false;
    findings.push({
      id: 'TS-NET-001',
      severity: 'fail',
      specRef: 'MVP §2.1 (MUST)',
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
      id: 'TS-NET-002',
      severity: 'fail',
      specRef: 'MVP §2 (MUST NOT)',
      title: 'Published network contains unresolved includes or env substitutions',
      evidence: 'Detected include directive or ${VAR} substitution in resolved JSON.',
      howToFix: 'Expand all HOCON includes and environment substitutions before publishing.'
    });
  }

  raw.tools.forEach((agent, idx) => {
    if (!isPlainObject(agent) || typeof agent.name !== 'string' || !agent.name.trim()) {
      valid = false;
      findings.push({
        id: 'TS-NET-001',
        severity: 'fail',
        specRef: 'MVP §2.1 (MUST)',
        title: `Agent at tools[${idx}] is missing a valid "name"`,
        evidence: `tools[${idx}].name = ${JSON.stringify(isPlainObject(agent) ? agent.name : agent)}`,
        howToFix: 'Every agent in "tools" must have a unique non-empty string "name".'
      });
    }
  });

  if (valid) {
    findings.push({
      id: 'TS-NET-PASS',
      severity: 'pass',
      specRef: 'MVP §2.1',
      title: 'Resolved network definition schema valid',
      evidence: `${raw.tools.length} agent(s) defined in resolved JSON.`,
      howToFix: 'No action needed.'
    });
  }

  return {
    valid,
    findings,
    network: raw as AgentNetworkDef
  };
}

export function validateLinks(raw: unknown): { valid: boolean; findings: Finding[]; links?: LinksMap } {
  const findings: Finding[] = [];
  if (raw === null || raw === undefined) {
    return { valid: true, findings };
  }

  if (!isPlainObject(raw)) {
    findings.push({
      id: 'TS-LINK-001',
      severity: 'warn',
      specRef: 'MVP §3.3 (links.json)',
      title: 'links.json is not a JSON object',
      evidence: `Received ${typeof raw}`,
      howToFix: 'Publish links.json with { "version": 1, "networks": { ... } }.'
    });
    return { valid: false, findings };
  }

  let valid = true;
  if (raw.version !== 1) {
    valid = false;
    findings.push({
      id: 'TS-LINK-001',
      severity: 'warn',
      specRef: 'MVP §3.3 (links.json)',
      title: 'links.json "version" should be 1',
      evidence: `version = ${JSON.stringify(raw.version)}`,
      howToFix: 'Set "version": 1 in links.json.'
    });
  }

  if (!isPlainObject(raw.networks)) {
    valid = false;
    findings.push({
      id: 'TS-LINK-001',
      severity: 'warn',
      specRef: 'MVP §3.3 (links.json)',
      title: 'links.json missing "networks" object',
      evidence: `networks = ${JSON.stringify(raw.networks)}`,
      howToFix: 'Add "networks": { "<local_network>": { "<alias>": "https://..." } }.'
    });
  } else {
    for (const [netName, map] of Object.entries(raw.networks)) {
      if (!isPlainObject(map)) continue;
      for (const [alias, url] of Object.entries(map)) {
        if (typeof url === 'string' && /^http:\/\//i.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])/i.test(url)) {
          findings.push({
            id: 'TS-LINK-HTTPS',
            severity: 'warn',
            specRef: 'MVP §3.2, §3.3 (MUST use HTTPS)',
            title: 'Non-HTTPS peer link in links.json',
            evidence: `${netName}.${alias} -> ${url}`,
            howToFix: 'Use HTTPS URLs for all production peer links.'
          });
        }
      }
    }
  }

  if (valid && findings.length === 0) {
    findings.push({
      id: 'TS-LINK-PASS',
      severity: 'pass',
      specRef: 'MVP §3.3',
      title: 'links.json format valid',
      evidence: 'version: 1 with valid networks map.',
      howToFix: 'No action needed.'
    });
  }

  return { valid, findings, links: raw as unknown as LinksMap };
}
