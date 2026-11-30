export * from './types.js';
export * from './validators.js';
export * from './graph.js';
export * from './policy.js';
export * from './prober.js';
export * from './scoring.js';
export * from './passport.js';
export * from './knowledge.js';
export * from './corpus.js';

import { validateManifest, validateNetwork, validateLinks, resolveNetworkEntry } from './validators.js';
import { analyzeGraph } from './graph.js';
import { reviewPolicy } from './policy.js';
import { scanInstructions } from './prober.js';
import { scoreAudit } from './scoring.js';
import { buildUnsignedPassport, sha256Hex } from './passport.js';
import type { Finding, GraphAnalysis, PassportReport } from './types.js';

export interface AuditBundleInput {
  targetUrl: string;
  requestedNetwork?: string;
  manifestRaw: string;
  networkRaw: string;
  linksRaw?: string | null;
  corsVerified?: boolean;
  registeredActionNames?: string[];
}

export interface AuditBundleOutput {
  report: Omit<PassportReport, 'signature'>;
  graph?: GraphAnalysis;
  findings: Finding[];
}

export async function auditSiteBundle(input: AuditBundleInput): Promise<AuditBundleOutput> {
  const findings: Finding[] = [];
  const manifestSha256 = await sha256Hex(input.manifestRaw);
  const networkSha256 = await sha256Hex(input.networkRaw);
  const linksSha256 = input.linksRaw ? await sha256Hex(input.linksRaw) : null;

  let parsedManifest: unknown;
  try {
    parsedManifest = JSON.parse(input.manifestRaw);
  } catch (err) {
    findings.push({
      id: 'TS-MAN-JSON',
      severity: 'fail',
      specRef: 'MVP §3.3',
      title: 'Manifest is not valid JSON',
      evidence: (err as Error).message,
      howToFix: 'Publish valid JSON at agent-manifest.json.'
    });
    const scored = scoreAudit(findings);
    return {
      findings,
      report: buildUnsignedPassport({
        targetUrl: input.targetUrl,
        networkName: input.requestedNetwork || 'unknown',
        verdict: scored.verdict,
        score: scored.score,
        pins: { manifestSha256, networkSha256, linksSha256 },
        findings,
        summary: scored.summary
      })
    };
  }

  const manRes = validateManifest(parsedManifest);
  findings.push(...manRes.findings);

  let parsedNetwork: unknown;
  try {
    parsedNetwork = JSON.parse(input.networkRaw);
  } catch (err) {
    findings.push({
      id: 'TS-NET-JSON',
      severity: 'fail',
      specRef: 'MVP §2',
      title: 'Network definition is not valid JSON',
      evidence: (err as Error).message,
      howToFix: 'Publish valid resolved JSON for the network definition.'
    });
  }

  const netRes = parsedNetwork !== undefined ? validateNetwork(parsedNetwork) : { valid: false, findings: [] };
  findings.push(...netRes.findings);

  let entryFrontMan: string | null = null;
  let resolvedNetworkName = input.requestedNetwork || 'unknown';
  if (manRes.manifest) {
    const resolved = resolveNetworkEntry(manRes.manifest, input.requestedNetwork);
    if (resolved.finding) findings.push(resolved.finding);
    if (resolved.entry) {
      entryFrontMan = resolved.entry.front_man;
      resolvedNetworkName = resolved.entry.name;
    }
  }

  let linkedAliases: string[] = [];
  if (input.linksRaw) {
    try {
      const linksParsed = JSON.parse(input.linksRaw);
      const linksRes = validateLinks(linksParsed);
      findings.push(...linksRes.findings);
      const netLinks = linksRes.links?.networks?.[resolvedNetworkName];
      if (netLinks && typeof netLinks === 'object') {
        linkedAliases = Object.keys(netLinks);
      }
    } catch (err) {
      findings.push({
        id: 'TS-LINK-JSON',
        severity: 'warn',
        specRef: 'MVP §3.3',
        title: 'links.json is not valid JSON',
        evidence: (err as Error).message,
        howToFix: 'Publish valid JSON at links.json.'
      });
    }
  }

  let graph: GraphAnalysis | undefined;
  if (netRes.network) {
    const g = analyzeGraph(netRes.network, entryFrontMan, [
      ...(input.registeredActionNames || []),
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
