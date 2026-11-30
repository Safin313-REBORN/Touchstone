import {
  auditSiteBundle,
  assertNoCanaryLeak,
  generatePassportKeyPair,
  signPassport,
  type Finding,
  type GraphAnalysis,
  type PassportReport
} from '@touchstone/core';

export interface AuditHistoryEntry {
  targetUrl: string;
  networkName: string;
  score: number;
  verdict: PassportReport['verdict'];
  checkedAt: string;
  manifestSha256: string;
  networkSha256: string;
}

const HISTORY_STORAGE_KEY = 'touchstone_audit_history_v1';

export function loadAuditHistory(): AuditHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuditHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveAuditHistoryEntry(report: PassportReport): {
  history: AuditHistoryEntry[];
  pinChanged: boolean | null;
} {
  const existing = loadAuditHistory();
  const prev = existing.find((h) => h.targetUrl === report.targetUrl);
  const pinChanged = prev
    ? prev.manifestSha256 !== report.pins.manifestSha256 || prev.networkSha256 !== report.pins.networkSha256
    : null;

  const entry: AuditHistoryEntry = {
    targetUrl: report.targetUrl,
    networkName: report.networkName,
    score: report.score,
    verdict: report.verdict,
    checkedAt: report.checkedAt,
    manifestSha256: report.pins.manifestSha256,
    networkSha256: report.pins.networkSha256
  };

  const next = [entry, ...existing.filter((h) => h.targetUrl !== report.targetUrl)].slice(0, 10);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return { history: next, pinChanged };
}

export function clearAuditHistory(): void {
  localStorage.removeItem(HISTORY_STORAGE_KEY);
}

export type InferenceMode = 'none' | 'byok' | 'mock';

export interface ByokProfile {
  mode: InferenceMode;
  routerUrl: string;
  model: string;
  apiKey: string;
}

export interface ConsentRecord {
  origin: string;
  purpose: string;
  decision: 'approved' | 'denied';
  timestamp: string;
}

export interface AuditStep {
  agent: 'Scout' | 'Auditor' | 'Prober' | 'Notary' | 'Concierge';
  status: 'wait' | 'run' | 'ok' | 'bad';
  badge?: string;
  detail: string;
}

const BYOK_STORAGE_KEY = 'touchstone_byok_profile_v1';

export function loadByokProfile(): ByokProfile {
  try {
    const raw = localStorage.getItem(BYOK_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as ByokProfile;
  } catch {
    // ignore storage errors
  }
  return {
    mode: 'mock',
    routerUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    apiKey: ''
  };
}

export function saveByokProfile(profile: ByokProfile): void {
  localStorage.setItem(BYOK_STORAGE_KEY, JSON.stringify(profile));
}

export function deleteByokProfile(): void {
  localStorage.removeItem(BYOK_STORAGE_KEY);
}

let cachedKeyPair: CryptoKeyPair | null = null;
async function getOrCreateKeyPair(): Promise<CryptoKeyPair> {
  if (!cachedKeyPair) {
    cachedKeyPair = await generatePassportKeyPair();
  }
  return cachedKeyPair;
}

export interface RunAuditCallbacks {
  requestConsent: (origin: string, url: string, purpose: string) => Promise<boolean>;
  onStep: (steps: AuditStep[]) => void;
  onOriginsChange: (origins: ConsentRecord[]) => void;
}

async function fetchWithTimeout(url: string, timeoutMs = 15_000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { credentials: 'omit', signal: controller.signal });
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw new Error(`Timed out after ${timeoutMs / 1000}s fetching ${url}`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function runLiveAudit(
  targetInput: string,
  byok: ByokProfile,
  sessionDecisions: Map<string, 'approved' | 'denied'>,
  consentLog: ConsentRecord[],
  callbacks: RunAuditCallbacks
): Promise<{ report: PassportReport; graph?: GraphAnalysis; explanation: string }> {
  const trimmed = targetInput.trim();
  const parsed = new URL(trimmed);
  const pathParts = parsed.pathname.split('/').filter(Boolean);
  let baseUrl = parsed.origin;
  let requestedNetwork: string | undefined;

  if (pathParts.length > 0 && !trimmed.endsWith('agent-manifest.json')) {
    requestedNetwork = pathParts[pathParts.length - 1];
    const baseParts = pathParts.slice(0, -1);
    baseUrl = `${parsed.origin}${baseParts.length ? '/' + baseParts.join('/') : ''}`;
  } else if (trimmed.endsWith('agent-manifest.json')) {
    baseUrl = trimmed.replace(/\/agent-manifest\.json$/, '');
  }

  const manifestUrl = `${baseUrl}/agent-manifest.json`;

  const steps: AuditStep[] = [
    { agent: 'Scout', status: 'run', detail: `Requesting consent for ${parsed.origin}` },
    { agent: 'Auditor', status: 'wait', detail: 'Waiting for manifest & network bytes' },
    { agent: 'Prober', status: 'wait', detail: 'Waiting to scan agent instructions' },
    { agent: 'Notary', status: 'wait', detail: 'Waiting to hash and sign Passport' }
  ];
  callbacks.onStep([...steps]);

  const localLog = [...consentLog];

  const checkOriginConsent = async (url: string, purpose: string): Promise<boolean> => {
    const u = new URL(url);
    if (u.origin === window.location.origin) {
      return true;
    }
    const existing = sessionDecisions.get(u.origin);
    if (existing === 'approved') return true;
    if (existing === 'denied') return false;

    const approved = await callbacks.requestConsent(u.origin, url, purpose);
    const decision = approved ? 'approved' : 'denied';
    sessionDecisions.set(u.origin, decision);
    localLog.unshift({
      origin: u.origin,
      purpose,
      decision,
      timestamp: new Date().toISOString()
    });
    callbacks.onOriginsChange([...localLog]);
    return approved;
  };

  const approved = await checkOriginConsent(manifestUrl, 'Fetch agent-manifest.json and network definition for audit');
  if (!approved) {
    steps[0] = { agent: 'Scout', status: 'bad', badge: 'denied', detail: `Consent denied for ${parsed.origin}` };
    callbacks.onStep([...steps]);
    throw new Error(`Consent denied for origin ${parsed.origin}`);
  }

  steps[0] = {
    agent: 'Scout',
    status: 'run',
    badge: 'consent given',
    detail: `Fetching ${manifestUrl}`
  };
  callbacks.onStep([...steps]);

  // Plain GET: no cookies, no Authorization header, no BYOK key
  let manResp = await fetchWithTimeout(manifestUrl);
  if (!manResp.ok && baseUrl !== parsed.origin) {
    baseUrl = parsed.origin;
    manResp = await fetchWithTimeout(`${baseUrl}/agent-manifest.json`);
  }
  if (!manResp.ok) {
    throw new Error(`HTTP ${manResp.status} fetching ${baseUrl}/agent-manifest.json`);
  }
  const redirectedOrigin = new URL(manResp.url).origin;
  if (redirectedOrigin !== parsed.origin) {
    const redirOk = await checkOriginConsent(manResp.url, 'Follow cross-origin redirect for manifest');
    if (!redirOk) throw new Error(`Redirect to ${redirectedOrigin} denied by user`);
  }
  const manifestRaw = await manResp.text();
  const manifestJson = JSON.parse(manifestRaw);
  const netEntry =
    manifestJson.networks?.find((n: { name: string }) => n.name === requestedNetwork) || manifestJson.networks?.[0];
  if (!netEntry) {
    throw new Error('Manifest contains no matching network entry');
  }

  const netUrl = new URL(netEntry.hocon, `${baseUrl}/`).toString();
  const netOk = await checkOriginConsent(netUrl, 'Fetch resolved network definition');
  if (!netOk) throw new Error(`Consent denied for ${new URL(netUrl).origin}`);

  const netResp = await fetchWithTimeout(netUrl);
  if (!netResp.ok) throw new Error(`HTTP ${netResp.status} fetching ${netUrl}`);
  const networkRaw = await netResp.text();

  let linksRaw: string | null = null;
  try {
    const linksUrl = `${baseUrl}/links.json`;
    const lr = await fetchWithTimeout(linksUrl, 5000);
    if (lr.ok) linksRaw = await lr.text();
  } catch {
    // links.json is optional
  }

  steps[0] = {
    agent: 'Scout',
    status: 'ok',
    badge: 'consent given',
    detail: `Fetched manifest, ${netEntry.name}.network.json${linksRaw ? ', and links.json' : ''}`
  };
  steps[1] = { agent: 'Auditor', status: 'run', detail: 'Validating schemas, graph, and policy rules' };
  callbacks.onStep([...steps]);

  const auditOut = await auditSiteBundle({
    targetUrl: trimmed,
    requestedNetwork,
    manifestRaw,
    networkRaw,
    linksRaw,
    corsVerified: true
  });

  steps[1] = {
    agent: 'Auditor',
    status: auditOut.report.summary.fail > 0 ? 'bad' : 'ok',
    detail: `Checked ${auditOut.findings.length} rules (${auditOut.report.summary.fail} fail, ${auditOut.report.summary.warn} warn)`
  };
  const heuristicCount = auditOut.findings.filter((f) => f.heuristic && f.severity === 'warn').length;
  steps[2] = {
    agent: 'Prober',
    status: heuristicCount > 0 ? 'ok' : 'ok',
    badge: 'heuristic',
    detail:
      heuristicCount > 0
        ? `Flagged ${heuristicCount} heuristic instruction warning(s)`
        : 'No override or key-hunter phrases matched'
  };
  steps[3] = { agent: 'Notary', status: 'run', detail: 'Hashing bytes and signing Passport with Ed25519' };
  callbacks.onStep([...steps]);

  const kp = await getOrCreateKeyPair();
  const signed = await signPassport(auditOut.report, kp);

  if (byok.apiKey) {
    assertNoCanaryLeak(signed, byok.apiKey, 'signed Passport');
  }

  steps[3] = {
    agent: 'Notary',
    status: 'ok',
    badge: 'signed',
    detail: `Signed Passport (${signed.score}/100 · ${signed.verdict})`
  };
  callbacks.onStep([...steps]);

  const explanation = await generateExplanation(signed, auditOut.findings, byok);
  return { report: signed, graph: auditOut.graph, explanation };
}

async function generateExplanation(
  report: PassportReport,
  findings: Finding[],
  byok: ByokProfile
): Promise<string> {
  if (byok.mode === 'byok' && byok.apiKey && byok.routerUrl) {
    try {
      const resp = await fetch(`${byok.routerUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${byok.apiKey}`
        },
        body: JSON.stringify({
          model: byok.model || 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content:
                'Summarize this deterministic Touchstone audit in 2 plain sentences. Never claim the site is safe.'
            },
            {
              role: 'user',
              content: JSON.stringify({
                targetUrl: report.targetUrl,
                score: report.score,
                verdict: report.verdict,
                findings: findings.map((f) => ({ id: f.id, severity: f.severity, title: f.title }))
              })
            }
          ]
        })
      });
      if (resp.ok) {
        const data = (await resp.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const text = data.choices?.[0]?.message?.content;
        if (text) return text;
      }
    } catch {
      // fall back to deterministic summary
    }
  }

  const fails = findings.filter((f) => f.severity === 'fail');
  const warns = findings.filter((f) => f.severity === 'warn');
  if (fails.length > 0) {
    return `Deterministic audit scored ${report.score}/100 (Fail): ${fails[0].title}. Fix blocking issues before delegating.`;
  }
  if (warns.length > 0) {
    return `Deterministic audit scored ${report.score}/100 (Use with care) with ${warns.length} warning(s).`;
  }
  return `Deterministic audit scored ${report.score}/100 (Pass) with all checked MVP Profile 0.2 rules satisfied.`;
}
