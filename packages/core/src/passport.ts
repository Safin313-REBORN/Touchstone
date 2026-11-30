import type { Finding, PassportPins, PassportReport, PassportSignature, Verdict } from './types.js';

export const PASSPORT_DISCLAIMER =
  'This report describes what was checked at one moment. It is not a guarantee that the site is safe. A signature proves who issued the report, not safety.';

export function canonicalize(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map((item) => canonicalize(item)).join(',') + ']';
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  const pairs: string[] = [];
  for (const k of keys) {
    if (obj[k] === undefined) continue;
    pairs.push(JSON.stringify(k) + ':' + canonicalize(obj[k]));
  }
  return '{' + pairs.join(',') + '}';
}

function getSubtle(): SubtleCrypto {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    return globalThis.crypto.subtle;
  }
  throw new Error('WebCrypto SubtleCrypto is required for SHA-256 and Ed25519 operations.');
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const bin = atob(b64 + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function sha256Hex(input: string | Uint8Array): Promise<string> {
  const data = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const buf = await getSubtle().digest('SHA-256', data as BufferSource);
  const bytes = new Uint8Array(buf);
  return 'sha256:' + Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function generatePassportKeyPair(): Promise<CryptoKeyPair> {
  return (await getSubtle().generateKey(
    { name: 'Ed25519' } as AlgorithmIdentifier,
    true,
    ['sign', 'verify']
  )) as CryptoKeyPair;
}

export async function exportPublicKeyJwk(publicKey: CryptoKey): Promise<JsonWebKey> {
  return await getSubtle().exportKey('jwk', publicKey);
}

export async function importPublicKeyJwk(jwk: JsonWebKey): Promise<CryptoKey> {
  return await getSubtle().importKey(
    'jwk',
    jwk,
    { name: 'Ed25519' } as AlgorithmIdentifier,
    true,
    ['verify']
  );
}

export async function signPassport(
  reportWithoutSig: Omit<PassportReport, 'signature'>,
  keyPair: CryptoKeyPair
): Promise<PassportReport> {
  const canonical = canonicalize(reportWithoutSig);
  const payload = new TextEncoder().encode(canonical);
  const sigBuf = await getSubtle().sign({ name: 'Ed25519' } as AlgorithmIdentifier, keyPair.privateKey, payload);
  const publicKeyJwk = await exportPublicKeyJwk(keyPair.publicKey);
  const keyHash = await sha256Hex(canonicalize(publicKeyJwk));

  const signature: PassportSignature = {
    alg: 'Ed25519',
    keyId: keyHash.slice(0, 23),
    publicKeyJwk,
    sig: toBase64Url(new Uint8Array(sigBuf))
  };

  return {
    ...reportWithoutSig,
    signature
  };
}

export async function verifyPassport(report: PassportReport): Promise<boolean> {
  if (!report.signature || report.signature.alg !== 'Ed25519') return false;
  const { signature, ...unsigned } = report;
  const canonical = canonicalize(unsigned);
  const payload = new TextEncoder().encode(canonical);
  const pubKey = await importPublicKeyJwk(signature.publicKeyJwk);
  const sigBytes = fromBase64Url(signature.sig);
  return await getSubtle().verify(
    { name: 'Ed25519' } as AlgorithmIdentifier,
    pubKey,
    sigBytes as BufferSource,
    payload
  );
}

export function buildUnsignedPassport(params: {
  targetUrl: string;
  networkName: string;
  verdict: Verdict;
  score: number;
  pins: PassportPins;
  findings: Finding[];
  summary: { fail: number; warn: number; pass: number; info: number };
  checkedAt?: string;
}): Omit<PassportReport, 'signature'> {
  return {
    version: '0.1',
    targetUrl: params.targetUrl,
    networkName: params.networkName,
    verdict: params.verdict,
    score: params.score,
    checkedAt: params.checkedAt || new Date().toISOString(),
    pins: params.pins,
    findings: params.findings,
    summary: params.summary,
    disclaimer: PASSPORT_DISCLAIMER
  };
}

export function containsCanaryKey(data: unknown, canaryKey: string): boolean {
  if (!canaryKey) return false;
  const serialized = typeof data === 'string' ? data : JSON.stringify(data);
  return serialized.includes(canaryKey);
}

export function assertNoCanaryLeak(data: unknown, canaryKey: string, contextLabel: string): void {
  if (containsCanaryKey(data, canaryKey)) {
    throw new Error(`Canary key leaked in ${contextLabel}`);
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderBadgeSvg(report: Pick<PassportReport, 'networkName' | 'score' | 'verdict'>): string {
  const color =
    report.verdict === 'pass' ? '#3CCB9A' : report.verdict === 'use_with_care' ? '#F2C94C' : '#FF7A6B';
  const label = report.verdict === 'pass' ? 'PASS' : report.verdict === 'use_with_care' ? 'CARE' : 'FAIL';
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
