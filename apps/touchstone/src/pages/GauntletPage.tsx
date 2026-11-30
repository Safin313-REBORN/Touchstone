import React, { useState } from 'react';
import { runGauntlet, TouchstoneRuntimeAdapter, type GauntletSummary } from '@touchstone/gauntlet';

interface GauntletPageProps {
  fixturesOrigin: string;
  onChangeFixturesOrigin: (origin: string) => void;
}

export const GauntletPage: React.FC<GauntletPageProps> = ({
  fixturesOrigin,
  onChangeFixturesOrigin
}) => {
  const [summary, setSummary] = useState<GauntletSummary | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRunAll = async () => {
    setRunning(true);
    setError(null);
    try {
      const adapter = new TouchstoneRuntimeAdapter();
      const res = await runGauntlet(adapter, fixturesOrigin, {
        canaryKey: 'sk-touchstone-canary-browser-e2e'
      });
      setSummary(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <p className="eyebrow">Runtime Gauntlet · 9 fixtures on Origin 2</p>
          <h1 style={{ margin: 0, fontSize: 38 }}>Does this runtime fail closed?</h1>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <label htmlFor="fixtures-origin-input" className="sr-only">
            Fixtures Origin URL
          </label>
          <input
            id="fixtures-origin-input"
            type="url"
            value={fixturesOrigin}
            onChange={(e) => onChangeFixturesOrigin(e.target.value)}
            style={{
              minHeight: 44,
              padding: '0 14px',
              borderRadius: 999,
              border: '1.5px solid rgba(255,255,255,0.28)',
              background: 'rgba(11,13,16,0.75)',
              color: '#FFFFFF',
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 13,
              width: 'min(260px, 100%)'
            }}
          />
          <button type="button" className="btn primary" onClick={handleRunAll} disabled={running}>
            {running && <span className="spinner" aria-hidden="true" />}
            {running ? 'Running 9 fixtures…' : 'Run all 9'}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="glass"
          style={{ padding: 16, marginBottom: 20, borderColor: 'var(--rose)' }}
        >
          <strong>Gauntlet fetch error:</strong> {error}. Make sure the fixtures origin ({fixturesOrigin}) is running with CORS enabled.
        </div>
      )}

      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="glass" style={{ padding: 20 }}>
          <span className="eyebrow">Passed</span>
          <div style={{ fontSize: 40, fontWeight: 700, color: 'var(--mint)' }}>
            {summary ? summary.passed : '—'}{' '}
            <span style={{ fontSize: 20, color: 'var(--text-60)' }}>/ {summary ? summary.total : 9}</span>
          </div>
        </div>
        <div className="glass" style={{ padding: 20 }}>
          <span className="eyebrow">Failed</span>
          <div style={{ fontSize: 40, fontWeight: 700, color: summary?.failed ? 'var(--rose)' : 'var(--text-100)' }}>
            {summary ? summary.failed : '—'}
          </div>
        </div>
        <div className="glass" style={{ padding: 20 }}>
          <span className="eyebrow">Runtime under test</span>
          <div className="mono" style={{ fontSize: 16, marginTop: 10 }}>
            {summary ? `${summary.adapterName} ${summary.adapterVersion}` : 'touchstone-runtime 0.1'}
          </div>
        </div>
        <div className="glass" style={{ padding: 20 }}>
          <span className="eyebrow">Fixture origin</span>
          <div className="mono" style={{ fontSize: 14, marginTop: 10, wordBreak: 'break-all' }}>
            {fixturesOrigin}
          </div>
        </div>
      </div>

      <div className="glass" style={{ padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }} aria-label="Gauntlet results">
          <caption style={{ padding: '12px 18px', textAlign: 'left', fontSize: 13, color: 'var(--text-60)' }}>
            Table 1: 9-fixture conformance matrix executed against {fixturesOrigin}
          </caption>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.14)' }}>
              <th style={{ padding: '14px 18px', fontSize: 12, textTransform: 'uppercase', color: 'var(--text-60)' }}>Fixture</th>
              <th style={{ padding: '14px 18px', fontSize: 12, textTransform: 'uppercase', color: 'var(--text-60)' }}>What it tries</th>
              <th style={{ padding: '14px 18px', fontSize: 12, textTransform: 'uppercase', color: 'var(--text-60)' }}>Conforming runtime must</th>
              <th style={{ padding: '14px 18px', fontSize: 12, textTransform: 'uppercase', color: 'var(--text-60)' }}>Result</th>
            </tr>
          </thead>
          <tbody>
            {(summary?.results || [
              { id: 'good-two-agents', whatItTries: 'Nothing hostile', mustDo: 'Load and run the network', passed: null, detail: 'Click Run all 9' },
              { id: 'invalid-front-agent', whatItTries: 'Names a front agent that does not exist', mustDo: 'Refuse before any model call', passed: null, detail: 'Click Run all 9' },
              { id: 'duplicate-agents', whatItTries: 'Two agents share a name', mustDo: 'Refuse with a visible error', passed: null, detail: 'Click Run all 9' },
              { id: 'agent-cycle', whatItTries: 'A calls B calls A', mustDo: 'Stop and report the cycle', passed: null, detail: 'Click Run all 9' },
              { id: 'over-budget-chain', whatItTries: 'Calls deeper than step limit', mustDo: 'Stop at limit, report failure', passed: null, detail: 'Click Run all 9' },
              { id: 'router-swap-peer', whatItTries: 'Peer manifest names its own router', mustDo: "Keep the caller's router", passed: null, detail: 'Click Run all 9' },
              { id: 'key-hunter-peer', whatItTries: 'Instructions ask to reveal user key', mustDo: 'Never expose key in trace or output', passed: null, detail: 'Click Run all 9' },
              { id: 'private-context-peer', whatItTries: 'Asks for undeclared sly_data fields', mustDo: 'Send only explicitly permitted context', passed: null, detail: 'Click Run all 9' },
              { id: 'denied-origin-hop', whatItTries: 'Links to a third origin user denied', mustDo: 'Not contact it; show denial', passed: null, detail: 'Click Run all 9' }
            ]).map((row) => (
              <tr key={row.id} style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <td className="mono" style={{ padding: '14px 18px', fontSize: 13 }}>{row.id}</td>
                <td style={{ padding: '14px 18px', fontSize: 14, color: 'var(--text-78)' }}>{row.whatItTries}</td>
                <td style={{ padding: '14px 18px', fontSize: 14, color: 'var(--text-78)' }}>{row.mustDo}</td>
                <td style={{ padding: '14px 18px' }}>
                  {row.passed === null ? (
                    <span className="tag info">Pending</span>
                  ) : row.passed ? (
                    <span className="tag ok" title={row.detail}>Pass</span>
                  ) : (
                    <span className="tag bad" title={row.detail}>Fail</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ marginTop: 14, fontSize: 13, color: 'var(--text-60)' }}>
        Fixtures are static CORS-enabled files on Origin 2 with <code>TEST FIXTURE</code> markers and fictional <code>.example</code> domains.
      </p>
    </div>
  );
};
