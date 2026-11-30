import React, { useEffect, useState } from 'react';
import { renderBadgeSvg, verifyPassport, type PassportReport } from '@touchstone/core';
import type { RouteId } from '../components/Navbar';

interface PassportPageProps {
  report: PassportReport | null;
  onNavigate: (route: RouteId) => void;
}

export const PassportPage: React.FC<PassportPageProps> = ({ report, onNavigate }) => {
  const [sigValid, setSigValid] = useState<boolean | null>(null);
  const [copyStatus, setCopyStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleVerifyPaste = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsed = JSON.parse(verifyInput) as PassportReport;
      const valid = await verifyPassport(parsed);
      setVerifyResult({
        ok: valid,
        msg: valid
          ? `Valid Ed25519 signature for "${parsed.networkName}" (${parsed.score}/100 · ${parsed.verdict}).`
          : 'Signature verification failed — report may have been modified.'
      });
    } catch (err) {
      setVerifyResult({ ok: false, msg: `Invalid JSON: ${(err as Error).message}` });
    }
  };

  useEffect(() => {
    if (!report) {
      setSigValid(null);
      return;
    }
    verifyPassport(report).then(setSigValid).catch(() => setSigValid(false));
  }, [report]);

  if (!report) {
    return (
      <div className="container" style={{ paddingTop: 48, paddingBottom: 72 }}>
        <div className="glass" style={{ padding: 40, textAlign: 'center', maxWidth: 640, margin: '0 auto' }}>
          <p className="eyebrow">Passport</p>
          <h1 style={{ margin: '0 0 12px', fontSize: 34 }}>No Passport issued yet</h1>
          <p style={{ color: 'var(--text-78)', margin: '0 0 24px' }}>
            Run an audit in the Console to generate a SHA-256 pinned, Ed25519-signed Passport report.
          </p>
          <button type="button" className="btn primary" onClick={() => onNavigate('console')}>
            Open Audit Console
          </button>
        </div>
      </div>
    );
  }

  const badgeSvg = renderBadgeSvg(report);
  const badgeSnippet = `<a href="${report.targetUrl}">\n  <img src="data:image/svg+xml;utf8,${encodeURIComponent(badgeSvg)}" alt="Touchstone Passport ${report.score}">\n</a>`;

  const copyBadge = async () => {
    try {
      await navigator.clipboard.writeText(badgeSnippet);
      setCopyStatus({ ok: true, msg: 'Badge HTML copied to clipboard.' });
      setTimeout(() => setCopyStatus(null), 2500);
    } catch {
      setCopyStatus({ ok: false, msg: 'Clipboard unavailable in this browser context.' });
    }
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `passport-${report.networkName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div>
          <p className="eyebrow">Touchstone Passport</p>
          <h1 style={{ margin: 0, fontSize: 34 }}>Signed verification certificate</h1>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn" onClick={() => onNavigate('console')}>
            Back to audit
          </button>
          <button type="button" className="btn primary" onClick={() => window.print()}>
            Print certificate
          </button>
        </div>
      </div>

      <div className="passport-grid">
        {/* Printable light certificate */}
        <article className="passport-cert" aria-label="Passport report">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>
            <div>
              <p className="eyebrow" style={{ color: '#8A6A17' }}>
                Touchstone Passport · report v{report.version}
              </p>
              <h2 style={{ margin: '0 0 8px', fontSize: 40, lineHeight: 1.05 }}>{report.networkName}</h2>
              <p className="mono" style={{ margin: '0 0 12px', fontSize: 13, color: '#4D5560', wordBreak: 'break-all' }}>
                {report.targetUrl}
              </p>
              <p style={{ margin: 0, color: '#4D5560', fontSize: 15 }}>
                Checked on {new Date(report.checkedAt).toUTCString()} from a visitor&apos;s browser.
              </p>
            </div>
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: 24,
                border: `4px solid ${report.verdict === 'pass' ? '#0F7A58' : report.verdict === 'use_with_care' ? '#8A6A00' : '#B3382C'}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
              aria-label={`Score ${report.score} out of 100`}
            >
              <span style={{ fontSize: 38, fontWeight: 700, lineHeight: 1 }}>{report.score}</span>
              <span className="mono" style={{ fontSize: 10, letterSpacing: '0.12em' }}>PASSPORT</span>
            </div>
          </div>

          <div style={{ marginTop: 24 }}>
            {report.findings.map((f, i) => (
              <div key={`${f.id}-${i}`} className="passport-row">
                <div>
                  <strong>{f.title}</strong>
                  <div className="mono" style={{ fontSize: 11, color: '#4D5560' }}>
                    {f.id} · {f.specRef}
                  </div>
                </div>
                <span className={`tag ${f.severity === 'fail' ? 'bad' : f.severity === 'warn' ? 'warn' : 'ok'}`}>
                  {f.severity}
                </span>
              </div>
            ))}
          </div>

          <p style={{ margin: '20px 0 0', fontSize: 13, color: '#4D5560' }}>{report.disclaimer}</p>
        </article>

        {/* Glass side panel */}
        <aside className="no-print" style={{ display: 'grid', gap: 16 }}>
          <div className="glass" style={{ padding: 20 }}>
            <p className="eyebrow">What was pinned</p>
            <div style={{ display: 'grid', gap: 8, fontSize: 13 }}>
              <div>
                <span style={{ color: 'var(--text-60)' }}>Manifest: </span>
                <span className="mono">{report.pins.manifestSha256.slice(0, 22)}…</span>
              </div>
              <div>
                <span style={{ color: 'var(--text-60)' }}>Network: </span>
                <span className="mono">{report.pins.networkSha256.slice(0, 22)}…</span>
              </div>
              <div>
                <span style={{ color: 'var(--text-60)' }}>links.json: </span>
                <span className="mono">{report.pins.linksSha256 ? `${report.pins.linksSha256.slice(0, 22)}…` : 'none'}</span>
              </div>
            </div>
            <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-60)' }}>
              If any SHA-256 hash changes, callers know the site changed after this audit.
            </p>
          </div>

          <div className="glass" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <p className="eyebrow" style={{ margin: 0 }}>Signed by</p>
              <span className={`tag ${sigValid ? 'ok' : 'bad'}`}>
                {sigValid === null ? 'Checking' : sigValid ? 'Ed25519 verified' : 'Invalid sig'}
              </span>
            </div>
            <strong style={{ fontSize: 15 }}>Touchstone browser key</strong>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--text-78)' }}>
              Ed25519 signature (<span className="mono">{report.signature?.keyId}</span>). Public key registry at{' '}
              <span className="mono">/passport/keys.json</span>. Proves the issuer, not safety.
            </p>
          </div>

          <div className="glass" style={{ padding: 20 }}>
            <p className="eyebrow">Embeddable badge</p>
            <div dangerouslySetInnerHTML={{ __html: badgeSvg }} style={{ marginBottom: 12 }} />
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn" style={{ flex: 1 }} onClick={copyBadge}>
                {copyStatus?.ok ? 'Copied' : 'Copy badge'}
              </button>
              <button type="button" className="btn primary" style={{ flex: 1 }} onClick={downloadJson}>
                Download JSON
              </button>
            </div>
            {copyStatus && (
              <p role={copyStatus.ok ? 'status' : 'alert'} style={{ margin: '8px 0 0', fontSize: 12, color: copyStatus.ok ? 'var(--mint)' : 'var(--rose)' }}>
                {copyStatus.msg}
              </p>
            )}
          </div>

          <div className="glass" style={{ padding: 20 }}>
            <p className="eyebrow">Verify any Passport JSON</p>
            <form onSubmit={handleVerifyPaste} style={{ display: 'grid', gap: 8 }}>
              <label htmlFor="verify-passport-json" className="sr-only">Paste Passport JSON</label>
              <textarea
                id="verify-passport-json"
                rows={3}
                value={verifyInput}
                onChange={(e) => setVerifyInput(e.target.value)}
                placeholder='{"version":"0.1","signature":{...}}'
                style={{
                  width: '100%',
                  padding: 10,
                  borderRadius: 12,
                  border: '1px solid rgba(255,255,255,0.22)',
                  background: 'rgba(11,13,16,0.75)',
                  color: '#FFFFFF',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: 11
                }}
              />
              <button type="submit" className="btn">Verify Ed25519 Signature</button>
              {verifyResult && (
                <p role="status" style={{ margin: 0, fontSize: 12, color: verifyResult.ok ? 'var(--mint)' : 'var(--rose)' }}>
                  {verifyResult.msg}
                </p>
              )}
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
};
