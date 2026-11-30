import React, { useEffect, useState } from 'react';
import type { RouteId } from './Navbar';

const COOKIE_CONSENT_KEY = 'touchstone_cookie_consent_v1';

interface CookieBannerProps {
  onNavigate: (route: RouteId) => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({ onNavigate }) => {
  const [choice, setChoice] = useState<'accepted' | 'rejected' | null>(() => {
    try {
      const val = localStorage.getItem(COOKIE_CONSENT_KEY);
      if (val === 'accepted' || val === 'rejected') return val;
    } catch {
      // ignore
    }
    return null;
  });

  useEffect(() => {
    const onReset = () => setChoice(null);
    window.addEventListener('touchstone:cookie-reset', onReset);
    return () => window.removeEventListener('touchstone:cookie-reset', onReset);
  }, []);

  if (choice !== null) return null;

  const decide = (val: 'accepted' | 'rejected') => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, val);
    } catch {
      // ignore
    }
    setChoice(val);
  };

  return (
    <aside
      role="region"
      aria-label="Cookie and storage notice"
      className="glass no-print"
      style={{
        position: 'fixed',
        bottom: 20,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(920px, calc(100% - 32px))',
        zIndex: 300,
        padding: '18px 22px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16
      }}
    >
      <div style={{ flex: '1 1 380px', fontSize: 14, color: 'var(--text-78)' }}>
        <strong style={{ color: 'var(--text-100)' }}>Zero tracking cookies.</strong> Touchstone uses only essential
        origin-scoped browser storage when you save BYOK settings or audit history.{' '}
        <a
          href="#/legal"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('legal');
          }}
          style={{ color: 'var(--sky)', textDecoration: 'underline' }}
        >
          Cookie &amp; Privacy Policy
        </a>
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="btn" onClick={() => decide('rejected')}>
          Reject non-essential
        </button>
        <button type="button" className="btn white" onClick={() => decide('accepted')}>
          Accept essential
        </button>
      </div>
    </aside>
  );
};
