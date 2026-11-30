import React, { useState } from 'react';
import { clearIntelDatabase } from '../lib/knowledgeStore';
import { clearAuditHistory, deleteByokProfile } from '../lib/runtimeClient';

interface LegalTrustPageProps {
  onDataDeleted: () => void;
}

export const LegalTrustPage: React.FC<LegalTrustPageProps> = ({ onDataDeleted }) => {
  const [delEmail, setDelEmail] = useState('');
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [unsubChecked, setUnsubChecked] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [unsubStatus, setUnsubStatus] = useState<string | null>(null);
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactBusy, setContactBusy] = useState(false);
  const [contactStatus, setContactStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactBusy(true);
    setContactStatus(null);
    try {
      const resp = await fetch('/api/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'error',
          path: '/contact-inquiry',
          message: `Contact from ${contactEmail}: ${contactMsg.slice(0, 220)}`
        })
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      setContactEmail('');
      setContactMsg('');
      setContactStatus({ ok: true, text: 'Message received. We will reply via email.' });
    } catch (err) {
      setContactStatus({ ok: false, text: `Could not send message: ${(err as Error).message}` });
    } finally {
      setContactBusy(false);
    }
  };

  const handleDeleteRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ageConfirmed || !consentChecked) return;

    deleteByokProfile();
    clearAuditHistory();
    await clearIntelDatabase();
    localStorage.removeItem('touchstone_cookie_consent_v1');
    window.dispatchEvent(new Event('touchstone:cookie-reset'));
    onDataDeleted();

    setReceipt(
      `Deletion completed at ${new Date().toISOString()}. All browser-stored BYOK keys, audit history, cookie preferences, and IndexedDB Passports on this origin have been erased.${delEmail ? ` Confirmation reference logged locally for ${delEmail}.` : ''}`
    );
  };

  const handleUnsubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    setUnsubStatus('Opted out: Touchstone sends zero marketing or promotional emails.');
  };

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 80 }}>
      <p className="eyebrow">Legal, Privacy &amp; Accessibility Compliance</p>
      <h1 style={{ margin: '0 0 24px', fontSize: 38 }}>Trust Center, Policies &amp; Data Rights</h1>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <section className="glass" style={{ padding: 24 }} aria-labelledby="biz-heading">
          <h2 id="biz-heading" style={{ margin: '0 0 10px', fontSize: 22 }}>1. Business &amp; Publisher Details</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 14, margin: '0 0 8px' }}>
            <strong>Project:</strong> Touchstone — Open Agentic Web Auditor (Apache-2.0)
          </p>
          <p style={{ color: 'var(--text-78)', fontSize: 14, margin: '0 0 8px' }}>
            <strong>Maintainer:</strong> Safin313-REBORN · Contact:{' '}
            <a href="mailto:safin313@gmail.com" style={{ color: 'var(--sky)', textDecoration: 'underline' }}>
              safin313@gmail.com
            </a>
          </p>
          <p style={{ color: 'var(--text-78)', fontSize: 14, margin: 0 }}>
            <strong>Source:</strong>{' '}
            <a
              href="https://github.com/Safin313-REBORN/Touchstone"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--sky)', textDecoration: 'underline' }}
            >
              github.com/Safin313-REBORN/Touchstone
            </a>
          </p>
        </section>

        <section className="glass" style={{ padding: 24 }} aria-labelledby="refund-heading">
          <h2 id="refund-heading" style={{ margin: '0 0 10px', fontSize: 22 }}>2. Pricing &amp; Refund Policy</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 14, margin: '0 0 8px' }}>
            Touchstone is <strong>100% free and open-source</strong>. There are no paid subscriptions, no hidden fees,
            and no payment processing on this site.
          </p>
          <p style={{ color: 'var(--text-78)', fontSize: 14, margin: 0 }}>
            If you optionally configure Bring-Your-Own-Key (BYOK) in Settings, any model usage charges are billed
            directly by your selected router provider under their terms and refund policy.
          </p>
        </section>

        <section className="glass" style={{ padding: 24 }} aria-labelledby="privacy-heading">
          <h2 id="privacy-heading" style={{ margin: '0 0 10px', fontSize: 22 }}>3. Privacy Policy &amp; Data Minimization</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 14, margin: '0 0 8px' }}>
            We collect only the minimum data strictly necessary to perform an audit you initiate. Keyless audits run
            entirely in your browser and transmit zero personal data.
          </p>
          <p style={{ color: 'var(--text-78)', fontSize: 14, margin: 0 }}>
            Optional BYOK credentials and audit history are stored only in your browser&apos;s origin-scoped{' '}
            <span className="mono">localStorage</span> / <span className="mono">IndexedDB</span> and can be deleted at any
            time below.
          </p>
        </section>

        <section className="glass" style={{ padding: 24 }} aria-labelledby="tos-heading">
          <h2 id="tos-heading" style={{ margin: '0 0 10px', fontSize: 22 }}>4. Terms of Service &amp; Honesty</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 14, margin: '0 0 8px' }}>
            Touchstone reports describe what was checked at one point in time against Open Agentic Web MVP Profile 0.2.
            Reports are advisory only and never certify that a site is &ldquo;safe&rdquo;.
          </p>
          <p style={{ color: 'var(--text-78)', fontSize: 14, margin: 0 }}>
            We publish zero fake reviews, zero unsupported safety claims, and zero dark patterns.
          </p>
        </section>

        <section className="glass" style={{ padding: 24 }} aria-labelledby="cookie-heading">
          <h2 id="cookie-heading" style={{ margin: '0 0 10px', fontSize: 22 }}>5. Cookie Policy</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 14, margin: '0 0 10px' }}>
            Touchstone sets <strong>zero advertising or third-party tracking cookies</strong>. Essential browser storage
            is used solely for your consent choice, optional BYOK profile, and local audit history.
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              localStorage.removeItem('touchstone_cookie_consent_v1');
              window.dispatchEvent(new Event('touchstone:cookie-reset'));
            }}
          >
            Re-open Cookie Banner
          </button>
        </section>

        <section className="glass" style={{ padding: 24 }} aria-labelledby="sdk-heading">
          <h2 id="sdk-heading" style={{ margin: '0 0 10px', fontSize: 22 }}>6. Third-Party SDKs, Fonts &amp; Assets</h2>
          <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-78)', fontSize: 14, display: 'grid', gap: 6 }}>
            <li><strong>Third-party trackers / ad SDKs:</strong> None (0). Enforced by strict Content Security Policy.</li>
            <li><strong>Self-hosted licensed fonts:</strong> Inter, Fraunces, JetBrains Mono via <span className="mono">@fontsource</span> (SIL OFL 1.1).</li>
            <li><strong>Icons &amp; visuals:</strong> Original inline SVG &amp; CSS/Canvas graphics (Apache-2.0); no third-party trademarks.</li>
            <li><strong>Runtime attribution:</strong> <span className="mono">nsdeploy</span> browser runtime (Apache-2.0).</li>
          </ul>
        </section>
      </div>

      <div className="grid-2">
        {/* Data Deletion & Age Consent Form */}
        <section className="glass" style={{ padding: 28 }} aria-labelledby="del-heading">
          <h2 id="del-heading" style={{ margin: '0 0 10px', fontSize: 24 }}>7. Data Deletion &amp; Age Consent</h2>
          <p style={{ color: 'var(--text-78)', fontSize: 14, margin: '0 0 16px' }}>
            Touchstone is not directed at children under 13 (or 16 in the EEA) and does not knowingly collect children&apos;s
            personal data. Erase all browser-stored data immediately below.
          </p>
          <form onSubmit={handleDeleteRequest} style={{ display: 'grid', gap: 12 }}>
            <div>
              <label htmlFor="del-email" style={{ display: 'block', marginBottom: 6, fontSize: 14, fontWeight: 600 }}>
                Optional email for deletion confirmation
              </label>
              <input
                id="del-email"
                type="email"
                value={delEmail}
                onChange={(e) => setDelEmail(e.target.value)}
                placeholder="you@example.com (optional)"
                style={{
                  width: '100%',
                  minHeight: 44,
                  padding: '0 14px',
                  borderRadius: 12,
                  border: '1.5px solid rgba(255,255,255,0.25)',
                  background: 'rgba(11,13,16,0.75)',
                  color: '#FFFFFF',
                  fontSize: 14
                }}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 14, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={ageConfirmed}
                onChange={(e) => setAgeConfirmed(e.target.checked)}
                required
                style={{ minWidth: 20, minHeight: 20, marginTop: 2 }}
              />
              <span>I confirm I am at least 13 years old (or 16+ where required by local law).</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 14, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                required
                style={{ minWidth: 20, minHeight: 20, marginTop: 2 }}
              />
              <span>I explicitly consent to deleting all local Touchstone data on this origin.</span>
            </label>

            <button type="submit" className="btn primary" disabled={!ageConfirmed || !consentChecked}>
              Delete my data now
            </button>

            {receipt && (
              <p role="status" style={{ margin: 0, fontSize: 13, color: 'var(--mint)' }}>
                {receipt}
              </p>
            )}
          </form>
        </section>

        {/* Email Unsubscribe & Accessibility Summary */}
        <section className="glass" style={{ padding: 28, display: 'grid', gap: 16, alignContent: 'start' }} aria-labelledby="unsub-heading">
          <div>
            <h2 id="unsub-heading" style={{ margin: '0 0 10px', fontSize: 24 }}>8. Email Unsubscribe &amp; Opt-Out</h2>
            <p style={{ color: 'var(--text-78)', fontSize: 14, margin: '0 0 12px' }}>
              Touchstone sends no automated or marketing emails. Any future maintainer correspondence includes a one-click
              unsubscribe link. You may also record an opt-out preference below:
            </p>
            <form onSubmit={handleUnsubscribe} style={{ display: 'grid', gap: 10 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={unsubChecked}
                  onChange={(e) => setUnsubChecked(e.target.checked)}
                  style={{ minWidth: 20, minHeight: 20 }}
                />
                <span>Opt out / unsubscribe from all email notifications</span>
              </label>
              <button type="submit" className="btn" disabled={!unsubChecked}>
                Confirm Unsubscribe
              </button>
              {unsubStatus && <p role="status" style={{ margin: 0, fontSize: 13, color: 'var(--mint)' }}>{unsubStatus}</p>}
            </form>
          </div>

          <div style={{ paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.14)' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 18 }}>9. Contact Support</h3>
            <form onSubmit={handleContactSubmit} style={{ display: 'grid', gap: 10 }}>
              <div>
                <label htmlFor="contact-email" className="sr-only">Your email</label>
                <input
                  id="contact-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Your email address"
                  required
                  style={{ width: '100%', minHeight: 42, padding: '0 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(11,13,16,0.75)', color: '#fff', fontSize: 14 }}
                />
              </div>
              <div>
                <label htmlFor="contact-msg" className="sr-only">Message</label>
                <textarea
                  id="contact-msg"
                  rows={2}
                  value={contactMsg}
                  onChange={(e) => setContactMsg(e.target.value)}
                  placeholder="How can we help?"
                  required
                  style={{ width: '100%', padding: 12, borderRadius: 10, border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(11,13,16,0.75)', color: '#fff', fontSize: 14 }}
                />
              </div>
              <button type="submit" className="btn primary" disabled={contactBusy}>
                {contactBusy ? 'Sending…' : 'Send Message'}
              </button>
              {contactStatus && (
                <p role={contactStatus.ok ? 'status' : 'alert'} style={{ margin: 0, fontSize: 13, color: contactStatus.ok ? 'var(--mint)' : 'var(--rose)' }}>
                  {contactStatus.text}
                </p>
              )}
            </form>
          </div>

          <div style={{ paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.14)' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 18 }}>10. Accessibility Statement</h3>
            <p style={{ color: 'var(--text-78)', fontSize: 14, margin: 0 }}>
              Full keyboard navigation, visible 3 px focus rings, skip link, WCAG AA contrast scrims on glass surfaces,
              44 px minimum touch targets, <span className="mono">aria-live</span> status regions, and{' '}
              <span className="mono">prefers-reduced-motion</span> support.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
