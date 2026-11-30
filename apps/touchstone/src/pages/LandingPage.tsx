import React, { useEffect, useState } from 'react';
import type { RouteId } from '../components/Navbar';

interface LandingPageProps {
  onNavigate: (route: RouteId) => void;
  onStartAudit: (url: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate, onStartAudit }) => {
  const [urlInput, setUrlInput] = useState(() =>
    typeof window !== 'undefined' ? `${window.location.origin}/agents/touchstone_desk` : 'https://touchstone-chi-two.vercel.app/agents/touchstone_desk'
  );
  const [copiedLinks, setCopiedLinks] = useState(false);

  const linksSnippet = `{
  "version": 1,
  "networks": {
    "my_concierge": {
      "touchstone": "https://touchstone-chi-two.vercel.app/agents/touchstone_check"
    }
  }
}`;

  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal-item'));
    if (typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 4) * 60}ms`;
      obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    onStartAudit(urlInput.trim());
  };

  return (
    <div>
      {/* Hero */}
      <section className="container" style={{ paddingTop: 64, paddingBottom: 72 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 440px), 1fr))',
            gap: 48,
            alignItems: 'center'
          }}
        >
          <div>
            <p className="eyebrow">Open agentic website · runs entirely in your browser</p>
            <h1
              style={{
                fontSize: 'clamp(42px, 5.8vw, 76px)',
                lineHeight: 1.04,
                letterSpacing: '-0.03em',
                margin: '0 0 24px',
                fontWeight: 700
              }}
            >
              Before your agent trusts another agent,{' '}
              <span className="display-accent">check it.</span>
            </h1>
            <p style={{ fontSize: 19, color: 'var(--text-78)', maxWidth: 540, margin: '0 0 32px' }}>
              Touchstone is an open agent network that audits other agentic websites against MVP Profile 0.2:
              manifest, network definition, peers, tools, keys, and consent. Get a signed Passport report, or let
              your own agents call <span className="mono">touchstone_check</span> before delegating.
            </p>

            <form onSubmit={handleSubmit} className="glass input-pill" style={{ maxWidth: 580 }}>
              <label htmlFor="hero-audit-url" className="sr-only">
                Agentic site URL to audit
              </label>
              <input
                id="hero-audit-url"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://touchstone-harbor-travel.vercel.app/agents/harbor_concierge"
                required
              />
              <button type="submit" className="btn white">
                Audit
              </button>
            </form>
            <p className="mono" style={{ margin: '12px 0 0', fontSize: 13, color: 'var(--text-60)' }}>
              No account. No server. Works with no API key.
            </p>
          </div>

          {/* Glass Hallmark Card */}
          <div className="glass glass-card" style={{ padding: 32 }}>
            <div className="refract-layer" aria-hidden="true" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <span className="eyebrow" style={{ margin: 0 }}>touchstone_desk · live pipeline</span>
              <span className="tag ok">Deterministic</span>
            </div>
            <div style={{ display: 'grid', gap: 12 }}>
              {[
                { name: 'Scout', role: 'Consent-gated manifest & network fetch', tag: 'CORS + SHA-256' },
                { name: 'Auditor', role: 'Schema, graph cycles, limits & policy', tag: 'MVP Profile 0.2' },
                { name: 'Prober', role: 'Heuristic instruction & key-hunter scan', tag: 'Untrusted data' },
                { name: 'Notary', role: 'Canonical JSON + Ed25519 Passport seal', tag: 'WebCrypto' }
              ].map((agent) => (
                <div
                  key={agent.name}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 16px',
                    borderRadius: 16,
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.14)'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>{agent.name}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-60)' }}>{agent.role}</div>
                  </div>
                  <span className="tag info">{agent.tag}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Marquee Band */}
      <section className="marquee-band" aria-label="Capabilities">
        <div className="marquee-track">
          {[
            'Audit any agentic site',
            'Attack a runtime',
            'Pin and vouch',
            'Consent before every call',
            'Keys stay in your browser',
            'Audit any agentic site',
            'Attack a runtime',
            'Pin and vouch',
            'Consent before every call',
            'Keys stay in your browser'
          ].map((item, idx) => (
            <span key={idx} className="mono" style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: idx % 2 === 0 ? 'var(--text-78)' : 'var(--brass)' }}>
              {item}
            </span>
          ))}
        </div>
      </section>

      {/* Problem Grid */}
      <section className="container" style={{ paddingTop: 88, paddingBottom: 88 }}>
        <p className="eyebrow">The problem</p>
        <h2 style={{ fontSize: 'clamp(32px, 4vw, 52px)', lineHeight: 1.08, margin: '0 0 40px', maxWidth: 780 }}>
          A peer network is untrusted input to your model.
        </h2>
        <div className="grid-4">
          {[
            { title: 'Swapped router', desc: 'Can a peer manifest replace the router or model you chose?' },
            { title: 'Key exposure', desc: 'Does your BYOK credential ever reach anyone but your own router?' },
            { title: 'Private context', desc: 'Is any sly_data field you did not name forwarded across the boundary?' },
            { title: 'Runaway loops', desc: 'Do cycles and over-budget chains stop with a visible error?' }
          ].map((card) => (
            <div key={card.title} className="glass glass-card reveal-item" style={{ padding: 24 }}>
              <h3 style={{ fontSize: 20, margin: '0 0 8px' }}>{card.title}</h3>
              <p style={{ margin: 0, color: 'var(--text-78)', fontSize: 15 }}>{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Three tools */}
      <section className="container" style={{ paddingBottom: 88 }}>
        <p className="eyebrow">Three tools, one network</p>
        <h2 style={{ fontSize: 'clamp(32px, 4vw, 52px)', lineHeight: 1.08, margin: '0 0 40px' }}>
          Audit it. Attack it. Vouch for it.
        </h2>
        <div className="grid-3">
          <div className="glass glass-card reveal-item" style={{ padding: 28 }}>
            <span className="tag ok">01 · Audit</span>
            <h3 style={{ fontSize: 26, margin: '14px 0 10px' }}>Check any agentic site</h3>
            <p style={{ margin: '0 0 20px', color: 'var(--text-78)' }}>
              Paste a URL. Scout fetches the manifest and network after you consent, Auditor validates against MVP
              Profile 0.2, Prober scans instructions heuristically.
            </p>
            <button type="button" className="btn" onClick={() => onNavigate('console')}>
              Open console →
            </button>
          </div>
          <div className="glass glass-card reveal-item" style={{ padding: 28 }}>
            <span className="tag ok">02 · Gauntlet</span>
            <h3 style={{ fontSize: 26, margin: '14px 0 10px' }}>Attack a runtime</h3>
            <p style={{ margin: '0 0 20px', color: 'var(--text-78)' }}>
              Nine fixture networks on a separate origin: one good, eight hostile. Verify whether a runtime fails
              closed on cycles, key theft, and denied origins.
            </p>
            <button type="button" className="btn" onClick={() => onNavigate('gauntlet')}>
              Run gauntlet →
            </button>
          </div>
          <div className="glass glass-card reveal-item" style={{ padding: 28 }}>
            <span className="tag ok">03 · Passport</span>
            <h3 style={{ fontSize: 26, margin: '14px 0 10px' }}>Pin and vouch</h3>
            <p style={{ margin: '0 0 20px', color: 'var(--text-78)' }}>
              A signed report with SHA-256 content hashes, so a site can prove what was checked and callers notice
              when files change.
            </p>
            <button type="button" className="btn" onClick={() => onNavigate('passport')}>
              View Passport →
            </button>
          </div>
        </div>
      </section>

      {/* Callable by any site */}
      <section className="container" style={{ paddingBottom: 96 }}>
        <div className="glass reveal-item" style={{ padding: 36 }}>
          <div className="grid-2" style={{ alignItems: 'center' }}>
            <div>
              <p className="eyebrow">Callable by any site</p>
              <h2 style={{ fontSize: 'clamp(28px, 3.6vw, 44px)', margin: '0 0 16px' }}>
                One line in links.json.
              </h2>
              <p style={{ color: 'var(--text-78)', margin: '0 0 24px' }}>
                Add <span className="mono">touchstone_check</span> as a peer. Before your concierge delegates to a
                stranger, it asks Touchstone for a verdict, and the runtime shows the user what was checked.
              </p>
              <button type="button" className="btn primary" onClick={() => onNavigate('kit')}>
                Explore Open Kit
              </button>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                <button
                  type="button"
                  className="btn"
                  style={{ minHeight: 36, padding: '0 14px', fontSize: 12 }}
                  onClick={() => {
                    navigator.clipboard?.writeText(linksSnippet).then(() => {
                      setCopiedLinks(true);
                      setTimeout(() => setCopiedLinks(false), 2000);
                    }).catch(() => {});
                  }}
                >
                  {copiedLinks ? 'Copied' : 'Copy links.json'}
                </button>
              </div>
              <pre
                className="mono"
                style={{
                  margin: 0,
                  padding: 20,
                  borderRadius: 20,
                  background: 'rgba(11, 13, 16, 0.72)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  fontSize: 13,
                  overflowX: 'auto',
                  color: '#E5ECF4'
                }}
              >
                {`// links.json on your site\n${linksSnippet}`}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Expandable FAQ */}
      <section className="container" style={{ paddingBottom: 96 }} aria-labelledby="faq-heading">
        <p className="eyebrow">Frequently Asked Questions</p>
        <h2 id="faq-heading" style={{ fontSize: 'clamp(28px, 3.6vw, 44px)', margin: '0 0 28px' }}>
          How Touchstone works
        </h2>
        <div style={{ display: 'grid', gap: 12 }}>
          {[
            {
              q: 'Does Touchstone work without an API key?',
              a: 'Yes. All schema, graph cycle, policy, and 18-signature heuristic checks run deterministically in your browser with no API key. An optional BYOK router only adds plain-language explanations.'
            },
            {
              q: 'Can an audited site or peer see my BYOK key?',
              a: 'No. Your key stays in origin-scoped localStorage and is sent only in the Authorization header to the router URL you configured — never to audited sites, peers, traces, or Passports.'
            },
            {
              q: 'What does an Ed25519 Passport prove?',
              a: 'It proves which browser key issued the report and pins the exact SHA-256 hashes of agent-manifest.json, the network definition, and links.json at that moment. It never guarantees that a site is safe.'
            },
            {
              q: 'How do I run the 9-fixture Gauntlet in CI?',
              a: 'Run `npx touchstone gauntlet --adapter ./my-adapter.js` from @touchstone/gauntlet, or open /gauntlet in your browser to test against the 9 static fixtures on Origin 2.'
            }
          ].map((item) => (
            <details key={item.q} className="glass" style={{ padding: '16px 22px' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 16, minHeight: 32 }}>
                {item.q}
              </summary>
              <p style={{ margin: '10px 0 0', color: 'var(--text-78)', fontSize: 15 }}>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
};
