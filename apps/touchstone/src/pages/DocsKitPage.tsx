import React, { useState } from 'react';
import { searchKnowledge } from '@touchstone/core';
import type { RouteId } from '../components/Navbar';

interface DocsKitPageProps {
  mode: 'kit' | 'docs';
  onNavigate: (route: RouteId) => void;
}

export const DocsKitPage: React.FC<DocsKitPageProps> = ({ mode, onNavigate }) => {
  const [query, setQuery] = useState('');
  const rules = searchKnowledge(query);

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <p className="eyebrow">{mode === 'kit' ? 'Open Kit · Apache-2.0' : 'Documentation · MVP Profile 0.2'}</p>
      <h1 style={{ margin: '0 0 24px', fontSize: 38 }}>
        {mode === 'kit' ? 'Reusable packages, API & MCP backend' : 'Spec pin, backend knowledge & honest limits'}
      </h1>

      <div className="grid-2" style={{ marginBottom: 28 }}>
        <div className="glass" style={{ padding: 26 }}>
          <h2 style={{ margin: '0 0 10px', fontSize: 22 }}>@touchstone/core &amp; Backend API</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 15 }}>
            Pure TypeScript validator, graph analyzer, policy reviewer, heuristic prober, deterministic scorer, and
            Ed25519 Passport signer — shared identically between the browser runtime and Touchstone&apos;s serverless
            backend.
          </p>
          <pre className="mono" style={{ fontSize: 12, padding: 14, borderRadius: 14, background: 'rgba(11,13,16,0.75)', overflowX: 'auto' }}>
{`GET  /api/health
GET  /api/knowledge?q=cycle
POST /api/audit
POST /api/verify-passport
POST /api/mcp  (JSON-RPC 2.0)`}
          </pre>
        </div>

        <div className="glass" style={{ padding: 26 }}>
          <h2 style={{ margin: '0 0 10px', fontSize: 22 }}>@touchstone/gauntlet &amp; fixtures/</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 15 }}>
            9 static CORS-enabled test fixtures hosted on Origin 2 plus a CLI (<span className="mono">npx touchstone gauntlet</span>)
            testing any <span className="mono">RuntimeAdapter</span> for fail-closed behavior and canary-key isolation.
          </p>
          <button type="button" className="btn primary" onClick={() => onNavigate('gauntlet')}>
            Run Gauntlet in browser
          </button>
        </div>

        <div className="glass" style={{ padding: 26 }}>
          <h2 style={{ margin: '0 0 10px', fontSize: 22 }}>Pinned Specification</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 15 }}>
            Conforms to <span className="mono">cognizant-ai-labs/agentic-web</span> MVP Profile 0.2 pinned at commit{' '}
            <span className="mono">e4a8727d5c</span> (11 Nov 2026). Uses the <span className="mono">nsdeploy</span>{' '}
            browser runtime (Apache-2.0) at <span className="mono">/runtime/index.js</span>.
          </p>
        </div>

        <div className="glass" style={{ padding: 26 }}>
          <h2 style={{ margin: '0 0 10px', fontSize: 22 }}>Honest Limits</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 15 }}>
            Touchstone checks public manifests, resolved network definitions, and heuristic instruction patterns at a
            single point in time. Server-side URL fetches enforce strict SSRF blocks (HTTPS-only, no private/loopback IPs).
          </p>
        </div>
      </div>

      {/* Interactive Spec & Threat-Model Knowledge Explorer */}
      <section className="glass" style={{ padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
          <div>
            <p className="eyebrow">MVP Profile 0.2 Knowledge Base</p>
            <h2 style={{ margin: 0, fontSize: 26 }}>Search rules, threat models &amp; fixes ({rules.length})</h2>
          </div>
          <label htmlFor="kb-search" className="sr-only">Search spec rules</label>
          <input
            id="kb-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search rule ID, cycle, BYOK, CORS..."
            style={{
              minHeight: 44,
              padding: '0 16px',
              borderRadius: 999,
              border: '1.5px solid rgba(255,255,255,0.28)',
              background: 'rgba(11,13,16,0.75)',
              color: '#FFFFFF',
              fontSize: 14,
              width: 280
            }}
          />
        </div>

        <div style={{ display: 'grid', gap: 12 }}>
          {rules.map((r) => (
            <article
              key={r.id}
              style={{
                padding: '16px 18px',
                borderRadius: 16,
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.14)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className={`tag ${r.severity === 'fail' ? 'bad' : 'warn'}`}>{r.severity}</span>
                  <strong>{r.title}</strong>
                </div>
                <span className="mono" style={{ fontSize: 12, color: 'var(--text-60)' }}>{r.id} · {r.specRef}</span>
              </div>
              <p style={{ margin: '8px 0 4px', fontSize: 14, color: 'var(--text-78)' }}>
                <strong>Threat:</strong> {r.threatModel}
              </p>
              <p style={{ margin: '0 0 8px', fontSize: 14, color: 'var(--text-78)' }}>{r.whyItMatters}</p>
              <pre className="mono" style={{ margin: 0, padding: 12, borderRadius: 12, background: 'rgba(11,13,16,0.8)', fontSize: 12, overflowX: 'auto' }}>
                {r.remediationSnippet}
              </pre>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
