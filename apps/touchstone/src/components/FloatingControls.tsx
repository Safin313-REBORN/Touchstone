import React, { useEffect, useState } from 'react';

export const FloatingControls: React.FC = () => {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 280);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div
      className="no-print"
      style={{
        position: 'fixed',
        bottom: 24,
        right: 20,
        zIndex: 90,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        alignItems: 'flex-end'
      }}
    >
      {showTop && (
        <button
          type="button"
          className="glass"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          style={{
            minWidth: 44,
            minHeight: 44,
            padding: '0 14px',
            borderRadius: 999,
            border: 'none',
            color: 'var(--text-100)',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: 13
          }}
        >
          ↑ Top
        </button>
      )}
      <a
        href={`https://wa.me/?text=${encodeURIComponent('Check out Touchstone — Open Agentic Web Auditor: https://touchstone-chi-two.vercel.app/')}`}
        target="_blank"
        rel="noopener noreferrer"
        className="glass"
        aria-label="Share Touchstone on WhatsApp"
        style={{
          minWidth: 44,
          minHeight: 44,
          padding: '0 16px',
          borderRadius: 999,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          fontWeight: 600,
          fontSize: 13,
          color: 'var(--text-100)'
        }}
      >
        <span aria-hidden="true">💬</span>
        <span>WhatsApp</span>
      </a>
      <a
        href="mailto:safin313@gmail.com?subject=Touchstone%20Support"
        className="glass"
        aria-label="Contact Touchstone support by email"
        style={{
          minWidth: 44,
          minHeight: 44,
          padding: '0 16px',
          borderRadius: 999,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          fontWeight: 600,
          fontSize: 13,
          color: 'var(--text-100)'
        }}
      >
        <span aria-hidden="true">✉</span>
        <span>Contact</span>
      </a>
    </div>
  );
};
