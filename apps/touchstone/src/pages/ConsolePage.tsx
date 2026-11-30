import React, { useEffect, useState } from 'react';
import { lookupRuleKnowledge, type GraphAnalysis, type PassportReport } from '@touchstone/core';
import type { AuditHistoryEntry, AuditStep, ByokProfile, ConsentRecord } from '../lib/runtimeClient';
import { askConciergeFollowUp, type ConciergeMessage } from '../lib/agenticLoop';
import { NetworkGraph } from '../components/NetworkGraph';
import type { RouteId } from '../components/Navbar';

interface ConsolePageProps {
  targetUrl: string;
  onChangeTargetUrl: (url: string) => void;
  onRunAudit: (url: string) => void;
  running: boolean;
  error: string | null;
  steps: AuditStep[];
  report: PassportReport | null;
  graph?: GraphAnalysis;
  pinChanged: boolean | null;
  history: AuditHistoryEntry[];
  intelCount: number;
  onClearHistory: () => void;
  explanation: string;
  origins: ConsentRecord[];
  byok: ByokProfile;
  onNavigate: (route: RouteId) => void;
}

export const ConsolePage: React.FC<ConsolePageProps> = ({
  targetUrl,
  onChangeTargetUrl,
  onRunAudit,
  running,
  error,
  steps,
  report,
  graph,
  pinChanged,
  history,
  intelCount,
  onClearHistory,
  explanation,
  origins,
  byok,
  onNavigate
}) => {
  const [filterSev, setFilterSev] = useState<'all' | 'fail' | 'warn' | 'pass'>('all');
  const [chatMsgs, setChatMsgs] = useState<ConciergeMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    setChatMsgs([]);
  }, [report?.checkedAt]);

  const askQuestion = async (q: string) => {
    if (!report || !q.trim()) return;
    const trimmed = q.trim();
    setChatInput('');
    setChatMsgs((prev) => [...prev, { role: 'user', text: trimmed }]);
    setAsking(true);
    try {
      const reply = await askConciergeFollowUp(trimmed, report, graph, byok, intelCount);
      setChatMsgs((prev) => [...prev, reply]);
    } finally {
      setAsking(false);
    }
  };

  const findings = report?.findings || [];
  const filteredFindings = filterSev === 'all' ? findings : findings.filter((f) => f.severity === filterSev);

  const verdictColor =
    report?.verdict === 'pass'
      ? 'var(--mint)'
      : report?.verdict === 'use_with_care'
        ? 'var(--warn)'
        : 'var(--rose)';

  const downloadJson = () => {
    if (!report) return;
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div>
          <p className="eyebrow">Audit Console</p>
          <h1 style={{ margin: 0, fontSize: 34 }}>Inspect an open agentic site</h1>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            onClick={() => onRunAudit(`${window.location.origin}/agents/touchstone_desk`)}
          >
            Self-audit Touchstone
          </button>
          <button type="button" className="btn" onClick={() => onNavigate('settings')}>
            Model &amp; Consent Settings
          </button>
        </div>
      </div>

      <div className="console-grid">
        {/* Left column: URL + Live Agent Steps */}
        <section className="glass" style={{ padding: 24 }} aria-label="Audit setup and trace">
          <p className="eyebrow">Site to audit</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onRunAudit(targetUrl);
            }}
            style={{ display: 'grid', gap: 10, marginBottom: 20 }}
          >
            <label htmlFor="console-url-input" className="sr-only">
              Site URL
            </label>
            <input
              id="console-url-input"
              type="url"
              value={targetUrl}
              onChange={(e) => onChangeTargetUrl(e.target.value)}
              placeholder="https://touchstone-harbor-travel.vercel.app/agents/harbor_concierge"
              required
              style={{
                width: '100%',
                minHeight: 44,
                padding: '0 14px',
                borderRadius: 14,
                border: '1.5px solid rgba(255,255,255,0.28)',
                background: 'rgba(11,13,16,0.75)',
                color: '#FFFFFF',
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: 13
              }}
            />
            <button type="submit" className="btn primary" disabled={running}>
              {running && <span className="spinner" aria-hidden="true" />}
              {running ? 'Auditing…' : 'Run Audit'}
            </button>
          </form>

          <p className="eyebrow">What the agents are doing</p>
          <div style={{ display: 'grid', gap: 10 }} aria-live="polite">
            {steps.map((s) => (
              <div
                key={s.agent}
                style={{
                  padding: '12px 14px',
                  borderRadius: 16,
                  background: 'rgba(255,255,255,0.06)',
                  border: `1.5px solid ${
                    s.status === 'run'
                      ? 'var(--brass)'
                      : s.status === 'bad'
                        ? 'var(--rose)'
                        : s.status === 'ok'
                          ? 'rgba(60,203,154,0.45)'
                          : 'rgba(255,255,255,0.14)'
                  }`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong>{s.agent}</strong>
                  <span
                    className={`tag ${
                      s.status === 'ok' ? 'ok' : s.status === 'bad' ? 'bad' : s.status === 'run' ? 'warn' : 'info'
                    }`}
                  >
                    {s.badge || s.status}
                  </span>
                </div>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--text-78)' }}>{s.detail}</p>
              </div>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              style={{
                marginTop: 14,
                padding: 12,
                borderRadius: 14,
                background: 'rgba(255,122,107,0.18)',
                border: '1px solid var(--rose)',
                fontSize: 13
              }}
            >
              <strong>Stopped:</strong> {error}
            </div>
          )}
        </section>

        {/* Middle column: Findings */}
        <main className="glass" style={{ padding: 24 }} aria-label="Findings">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
            <div>
              <p className="eyebrow">
                Findings · {findings.length} rule(s)
              </p>
              <h2 style={{ margin: 0, fontSize: 28 }}>
                {report ? report.networkName : 'Ready to audit'}
              </h2>
            </div>
            {report && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button type="button" className="tag info" style={{ cursor: 'pointer', border: 'none' }} onClick={() => setFilterSev('all')}>
                  All ({findings.length})
                </button>
                <button type="button" className="tag bad" style={{ cursor: 'pointer' }} onClick={() => setFilterSev('fail')}>
                  {report.summary.fail} fail
                </button>
                <button type="button" className="tag warn" style={{ cursor: 'pointer' }} onClick={() => setFilterSev('warn')}>
                  {report.summary.warn} warn
                </button>
                <button type="button" className="tag ok" style={{ cursor: 'pointer' }} onClick={() => setFilterSev('pass')}>
                  {report.summary.pass} pass
                </button>
              </div>
            )}
          </div>

          {explanation && (
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 16,
                background: 'rgba(201,162,75,0.12)',
                border: '1px solid rgba(201,162,75,0.4)',
                marginBottom: 16,
                fontSize: 14
              }}
            >
              <strong style={{ color: 'var(--brass)' }}>Concierge summary:</strong> {explanation}
              {pinChanged !== null && (
                <span className={`tag ${pinChanged ? 'warn' : 'ok'}`} style={{ marginLeft: 10 }}>
                  {pinChanged ? 'Pins changed since last audit' : 'Pins unchanged'}
                </span>
              )}
            </div>
          )}

          {report && <NetworkGraph graph={graph} networkName={report.networkName} />}

          {report && (
            <section
              style={{
                padding: '14px 16px',
                borderRadius: 16,
                background: 'rgba(91,140,255,0.08)',
                border: '1px solid rgba(91,140,255,0.32)',
                marginBottom: 16
              }}
              aria-label="Ask Concierge"
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                <span className="eyebrow" style={{ margin: 0, color: 'var(--sky)' }}>Concierge Agent · Follow-up Q&amp;A</span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {['How to fix', 'Compare benchmarks', 'Explain graph'].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      className="tag info"
                      style={{ cursor: 'pointer' }}
                      onClick={() => askQuestion(chip)}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              {chatMsgs.length > 0 && (
                <div style={{ display: 'grid', gap: 8, marginBottom: 10, maxHeight: 200, overflowY: 'auto' }}>
                  {chatMsgs.map((m, i) => (
                    <div
                      key={i}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 12,
                        background: m.role === 'user' ? 'rgba(255,255,255,0.1)' : 'rgba(11,13,16,0.65)',
                        fontSize: 13
                      }}
                    >
                      <strong>{m.role === 'user' ? 'You' : 'Concierge'}:</strong> {m.text}
                      {m.toolsUsed && (
                        <div className="mono" style={{ fontSize: 10, color: 'var(--text-60)', marginTop: 4 }}>
                          tools: {m.toolsUsed.join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  askQuestion(chatInput);
                }}
                style={{ display: 'flex', gap: 8 }}
              >
                <label htmlFor="concierge-qa-input" className="sr-only">Ask Concierge a follow-up question</label>
                <input
                  id="concierge-qa-input"
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask Concierge about findings, fixes, or benchmarks…"
                  style={{
                    flex: 1,
                    minHeight: 40,
                    padding: '0 12px',
                    borderRadius: 10,
                    border: '1px solid rgba(255,255,255,0.22)',
                    background: 'rgba(11,13,16,0.75)',
                    color: '#FFFFFF',
                    fontSize: 13
                  }}
                />
                <button type="submit" className="btn" style={{ minHeight: 40 }} disabled={asking}>
                  {asking ? 'Thinking…' : 'Ask'}
                </button>
              </form>
            </section>
          )}

          <div style={{ display: 'grid', gap: 12 }}>
            {filteredFindings.map((f, idx) => (
              <article
                key={`${f.id}-${idx}`}
                style={{
                  padding: '14px 16px',
                  borderRadius: 16,
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.14)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className={`tag ${f.severity === 'fail' ? 'bad' : f.severity === 'warn' ? 'warn' : 'ok'}`}>
                      {f.severity}
                    </span>
                    {f.heuristic && <span className="tag info">Heuristic</span>}
                    <strong>{f.title}</strong>
                  </div>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--text-60)' }}>
                    {f.id} · {f.specRef}
                  </span>
                </div>
                <p style={{ margin: '8px 0 4px', fontSize: 14, color: 'var(--text-78)' }}>{f.evidence}</p>
                {f.severity !== 'pass' && (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-60)' }}>
                    <strong>How to fix:</strong> {f.howToFix}
                  </p>
                )}
                {(() => {
                  const kb = f.severity !== 'pass' ? lookupRuleKnowledge(f.id) : undefined;
                  if (!kb) return null;
                  return (
                    <details style={{ marginTop: 10, fontSize: 13, color: 'var(--text-78)' }}>
                      <summary style={{ cursor: 'pointer', color: 'var(--sky)', fontWeight: 600 }}>
                        Spec knowledge &amp; remediation ({kb.specRef})
                      </summary>
                      <div style={{ marginTop: 8, display: 'grid', gap: 6 }}>
                        <div><strong>Threat model:</strong> {kb.threatModel}</div>
                        <div><strong>Why it matters:</strong> {kb.whyItMatters}</div>
                        {kb.gauntletFixture && (
                          <div><strong>Gauntlet fixture:</strong> <span className="mono">{kb.gauntletFixture}</span></div>
                        )}
                        <pre className="mono" style={{ margin: 0, padding: 10, borderRadius: 10, background: 'rgba(11,13,16,0.8)', fontSize: 11, overflowX: 'auto' }}>
                          {kb.remediationSnippet}
                        </pre>
                      </div>
                    </details>
                  );
                })()}
              </article>
            ))}
            {findings.length === 0 && (
              <p style={{ color: 'var(--text-60)', margin: '24px 0' }}>
                Enter an agentic site URL on the left (or click Self-audit Touchstone) to inspect its manifest, graph,
                policy, and instructions.
              </p>
            )}
          </div>
        </main>

        {/* Right column: Verdict, Origins, Key status */}
        <aside className="glass" style={{ padding: 24 }} aria-label="Verdict and origins">
          <div style={{ display: 'flex', gap: 18, alignItems: 'center', marginBottom: 20 }}>
            <div
              style={{
                width: 108,
                height: 108,
                borderRadius: '50%',
                border: `6px solid ${report ? verdictColor : 'rgba(255,255,255,0.2)'}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
              aria-label={report ? `Score ${report.score} out of 100` : 'No score yet'}
            >
              <span style={{ fontSize: 34, fontWeight: 700, lineHeight: 1 }}>
                {report ? report.score : '—'}
              </span>
              <span className="mono" style={{ fontSize: 11, color: 'var(--text-60)' }}>of 100</span>
            </div>
            <div>
              {report ? (
                <span className={`tag ${report.verdict === 'pass' ? 'ok' : report.verdict === 'use_with_care' ? 'warn' : 'bad'}`}>
                  {report.verdict.replace(/_/g, ' ')}
                </span>
              ) : (
                <span className="tag info">Pending</span>
              )}
              <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--text-78)' }}>
                Reports describe what was checked at one moment, never a guarantee of safety.
              </p>
            </div>
          </div>

          <p className="eyebrow">Origins contacted</p>
          <div
            style={{
              borderRadius: 16,
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.14)',
              marginBottom: 18
            }}
          >
            {origins.length === 0 ? (
              <div style={{ padding: '12px 14px', fontSize: 13, color: 'var(--text-60)' }}>
                No third-party origins contacted yet.
              </div>
            ) : (
              origins.slice(0, 5).map((o, idx) => (
                <div
                  key={`${o.origin}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 14px',
                    borderTop: idx > 0 ? '1px solid rgba(255,255,255,0.1)' : 'none',
                    gap: 8
                  }}
                >
                  <span className="mono" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {o.origin}
                  </span>
                  <span className={`tag ${o.decision === 'approved' ? 'ok' : 'bad'}`}>{o.decision}</span>
                </div>
              ))
            )}
          </div>

          <p className="eyebrow">Your key</p>
          <div
            style={{
              borderRadius: 16,
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.14)',
              padding: '12px 14px',
              fontSize: 13,
              marginBottom: 20
            }}
          >
            <strong style={{ color: 'var(--mint)' }}>
              {byok.mode === 'byok' && byok.apiKey
                ? 'Sent only to your selected router.'
                : 'No API key configured (deterministic keyless mode).'}
            </strong>
            <div style={{ color: 'var(--text-60)', marginTop: 4 }}>
              Never sent to audited sites, URLs, prompts, traces, or reports.
            </div>
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            <button
              type="button"
              className="btn primary"
              disabled={!report}
              onClick={() => onNavigate('passport')}
            >
              View signed Passport
            </button>
            <button type="button" className="btn" disabled={!report} onClick={downloadJson}>
              Download JSON
            </button>
          </div>

          {history.length > 0 && (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <p className="eyebrow" style={{ margin: 0 }}>Recent audits</p>
                <button
                  type="button"
                  onClick={onClearHistory}
                  style={{ background: 'none', border: 'none', color: 'var(--text-60)', fontSize: 12, cursor: 'pointer' }}
                >
                  Clear
                </button>
              </div>
              <div style={{ display: 'grid', gap: 6 }}>
                {history.slice(0, 4).map((h) => (
                  <button
                    key={h.targetUrl}
                    type="button"
                    onClick={() => onRunAudit(h.targetUrl)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 10px',
                      borderRadius: 12,
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      color: 'inherit',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: 12
                    }}
                  >
                    <span className="mono" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>
                      {h.networkName}
                    </span>
                    <span className={`tag ${h.verdict === 'pass' ? 'ok' : h.verdict === 'use_with_care' ? 'warn' : 'bad'}`}>
                      {h.score}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
