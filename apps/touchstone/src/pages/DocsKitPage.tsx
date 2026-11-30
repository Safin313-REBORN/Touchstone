import React from 'react';
import type { RouteId } from '../components/Navbar';

interface DocsKitPageProps {
  mode: 'kit' | 'docs';
  onNavigate: (route: RouteId) => void;
}

export const DocsKitPage: React.FC<DocsKitPageProps> = ({ mode, onNavigate }) => {
  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <p className="eyebrow">{mode === 'kit' ? 'Open Kit · Apache-2.0' : 'Documentation · MVP Profile 0.2'}</p>
      <h1 style={{ margin: '0 0 24px', fontSize: 38 }}>
        {mode === 'kit' ? 'Reusable packages & schemas' : 'Spec pin, scoring, and honest limits'}
      </h1>

      <div className="grid-2">
        <div className="glass" style={{ padding: 26 }}>
          <h2 style={{ margin: '0 0 10px', fontSize: 22 }}>@touchstone/core &amp; schemas/</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 15 }}>
            Pure TypeScript validator, graph analyzer (front_man, unique names, missing agents, cycles, depth/fan-out),
            policy reviewer, heuristic instruction prober, deterministic scorer, and Ed25519 Passport signer. Runs in
            browser, Web Worker, and Node.
          </p>
          <pre className="mono" style={{ fontSize: 12, padding: 14, borderRadius: 14, background: 'rgba(11,13,16,0.75)', overflowX: 'auto' }}>
{`import { auditSiteBundle, signPassport } from '@touchstone/core';`}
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
            Touchstone checks public manifests, resolved network graphs, and heuristic instruction patterns at a single
            point in time. It never claims a site is &ldquo;safe&rdquo;, and heuristic scans can produce false positives.
          </p>
        </div>
      </div>
    </div>
  );
};
