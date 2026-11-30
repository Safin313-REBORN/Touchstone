import React, { useEffect, useState } from 'react';
import { BENCHMARK_SITES_DATASET, searchKnowledge, THREAT_CORPUS } from '@touchstone/core';
import { clearIntelDatabase, exportIntelDatabaseJson, importIntelDatabaseJson, listIntelPassports } from '../lib/knowledgeStore';
import { downloadJsonFile } from '../lib/download';
import type { RouteId } from '../components/Navbar';

interface DocsKitPageProps {
  mode: 'kit' | 'docs';
  onNavigate: (route: RouteId) => void;
}

export const DocsKitPage: React.FC<DocsKitPageProps> = ({ mode, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [storedCount, setStoredCount] = useState(0);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const rules = searchKnowledge(query);

  useEffect(() => {
    listIntelPassports().then((items) => setStoredCount(items.length)).catch(() => {});
  }, []);

  const handleExportDb = async () => {
    const json = await exportIntelDatabaseJson();
    downloadJsonFile('touchstone-intel-db.json', json);
  };

  const handleClearDb = async () => {
    await clearIntelDatabase();
    setStoredCount(0);
    setBackupMsg('Cleared local database.');
  };

  const handleRestoreDb = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = await importIntelDatabaseJson(text);
      const items = await listIntelPassports();
      setStoredCount(items.length);
      setBackupMsg(`Restored ${restored} Passport(s) from backup.`);
    } catch (err) {
      setBackupMsg(`Restore failed: ${(err as Error).message}`);
    }
  };

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <p className="eyebrow">{mode === 'kit' ? 'Open Kit · Apache-2.0' : 'Documentation · MVP Profile 0.2'}</p>
      <h1 style={{ margin: '0 0 24px', fontSize: 38 }}>
        {mode === 'kit' ? 'Reusable packages, API & MCP backend' : 'Trained threat corpus, benchmarks & intel store'}
      </h1>

      {mode === 'kit' && (
        <section aria-label="Touchstone tools and services by sector" className="glass" style={{ padding: 24, marginBottom: 24 }}>
          <p className="eyebrow">Ecosystem Directory · By Sector</p>
          <h2 style={{ margin: '0 0 16px', fontSize: 22 }}>All Touchstone Tools & Services</h2>
          <div className="grid-2" style={{ gap: 16 }}>
            {[
              {
                sector: '1. Auditing & Security Verification',
                items: [
                  { label: 'Audit Console', url: 'https://touchstone-chi-two.vercel.app/audit', desc: 'Consent-gated browser auditor' },
                  { label: 'Runtime Gauntlet', url: 'https://touchstone-chi-two.vercel.app/gauntlet', desc: '9 hostile & valid fail-closed fixtures' },
                  { label: 'Passport & Verifier', url: 'https://touchstone-chi-two.vercel.app/passport', desc: 'Ed25519-signed & SHA-256 pinned certificates' }
                ]
              },
              {
                sector: '2. Reference Open Agentic Origins',
                items: [
                  { label: 'Harbor Travel Origin', url: 'https://touchstone-harbor-travel.vercel.app/', desc: 'Valid multi-agent travel concierge' },
                  { label: 'Gauntlet Fixtures Origin', url: 'https://touchstone-fixtures.vercel.app/', desc: 'Hostile & valid test manifests' },
                  { label: 'Touchstone Desk Agent', url: 'https://touchstone-chi-two.vercel.app/agents/touchstone_desk', desc: 'Self-published MVP Profile 0.2 manifest' }
                ]
              },
              {
                sector: '3. Serverless REST & MCP APIs',
                items: [
                  { label: 'MCP Server (JSON-RPC)', url: 'https://touchstone-chi-two.vercel.app/api/mcp', desc: 'Model Context Protocol tool endpoint' },
                  { label: 'Server Audit API', url: 'https://touchstone-chi-two.vercel.app/api/audit', desc: 'SSRF-protected remote manifest auditor' },
                  { label: 'Passport Verifier API', url: 'https://touchstone-chi-two.vercel.app/api/verify-passport', desc: 'Cryptographic Ed25519 signature verifier' },
                  { label: 'Knowledge & Corpus APIs', url: 'https://touchstone-chi-two.vercel.app/api/knowledge', desc: 'MVP Profile 0.2 rules & threat signatures' }
                ]
              },
              {
                sector: '4. Developer Kit, Docs & Source',
                items: [
                  { label: 'Docs & Threat Corpus', url: 'https://touchstone-chi-two.vercel.app/docs', desc: 'Rule search, benchmarks & IndexedDB export' },
                  { label: 'Trust & Legal Center', url: 'https://touchstone-chi-two.vercel.app/legal', desc: 'Privacy, Terms, Cookies & Data Deletion' },
                  { label: 'GitHub Repository', url: 'https://github.com/Safin313-REBORN/Touchstone', desc: '@touchstone/core, @touchstone/gauntlet & web' }
                ]
              }
            ].map((group) => (
              <div
                key={group.sector}
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)'
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--mint)', marginBottom: 10 }}>
                  {group.sector}
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  {group.items.map((item) => (
                    <div key={item.label} style={{ fontSize: 13 }}>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontWeight: 600, color: 'var(--text-100)', textDecoration: 'underline' }}
                      >
                        {item.label}
                      </a>
                      <div style={{ fontSize: 12, color: 'var(--text-60)' }}>{item.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Stored Data & Corpus Metrics */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="glass" style={{ padding: 20 }}>
          <span className="eyebrow">Threat Signatures</span>
          <div style={{ fontSize: 36, fontWeight: 700, color: 'var(--brass)' }}>{THREAT_CORPUS.length}</div>
          <div style={{ fontSize: 12, color: 'var(--text-60)' }}>5 attack categories</div>
        </div>
        <div className="glass" style={{ padding: 20 }}>
          <span className="eyebrow">Spec Rules</span>
          <div style={{ fontSize: 36, fontWeight: 700, color: 'var(--mint)' }}>{rules.length}</div>
          <div style={{ fontSize: 12, color: 'var(--text-60)' }}>MVP Profile 0.2</div>
        </div>
        <div className="glass" style={{ padding: 20 }}>
          <span className="eyebrow">Benchmark Profiles</span>
          <div style={{ fontSize: 36, fontWeight: 700, color: 'var(--sky)' }}>{BENCHMARK_SITES_DATASET.length}</div>
          <div style={{ fontSize: 12, color: 'var(--text-60)' }}>Reference baselines</div>
        </div>
        <div className="glass" style={{ padding: 20 }}>
          <span className="eyebrow">Stored Passports</span>
          <div style={{ fontSize: 36, fontWeight: 700 }}>{storedCount}</div>
          <div style={{ fontSize: 12, color: 'var(--text-60)' }}>IndexedDB intel store</div>
        </div>
      </div>

      <div className="glass" style={{ padding: 20, marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <strong>Local Intelligence Database (IndexedDB + Benchmark Dataset)</strong>
          <div style={{ fontSize: 13, color: 'var(--text-78)' }}>
            Export all stored signed Passports, threat signatures, and benchmark profiles as JSON.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn primary" onClick={handleExportDb}>Backup DB (JSON)</button>
          <label className="btn" style={{ cursor: 'pointer' }}>
            Restore Backup
            <input type="file" accept="application/json" onChange={handleRestoreDb} style={{ display: 'none' }} />
          </label>
          <button type="button" className="btn" onClick={handleClearDb}>Clear Stored Passports</button>
          {backupMsg && <span role="status" style={{ fontSize: 12, color: 'var(--mint)' }}>{backupMsg}</span>}
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 28 }}>
        <div className="glass" style={{ padding: 26 }}>
          <h2 style={{ margin: '0 0 10px', fontSize: 22 }}>@touchstone/core &amp; Backend API</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 15 }}>
            Pure TypeScript validator, graph analyzer, policy reviewer, 18-signature heuristic prober, deterministic
            scorer, and Ed25519 Passport signer — shared between the browser and serverless backend.
          </p>
          <pre className="mono" style={{ fontSize: 12, padding: 14, borderRadius: 14, background: 'rgba(11,13,16,0.75)', overflowX: 'auto' }}>
{`GET  /api/health
GET  /api/knowledge?q=cycle
GET  /api/corpus?category=credential
POST /api/audit
POST /api/verify-passport
POST /api/mcp  (JSON-RPC 2.0)`}
          </pre>
        </div>

        <div className="glass" style={{ padding: 26 }}>
          <h2 style={{ margin: '0 0 10px', fontSize: 22 }}>@touchstone/gauntlet &amp; Benchmark Baselines</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 15 }}>
            9 static CORS-enabled test fixtures hosted on Origin 2 plus a CLI (<span className="mono">npx touchstone gauntlet</span> and{' '}
            <span className="mono">touchstone audit &lt;url&gt;</span>).
          </p>
          <button type="button" className="btn primary" onClick={() => onNavigate('gauntlet')}>
            Run Gauntlet in browser
          </button>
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
              width: 'min(280px, 100%)'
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
