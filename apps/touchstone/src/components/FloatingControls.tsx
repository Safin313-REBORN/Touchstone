import React, { useEffect, useState } from 'react';

interface FloatingControlsProps {
  chatOpen?: boolean;
  onToggleChat?: () => void;
}

export const FloatingControls: React.FC<FloatingControlsProps> = ({ chatOpen, onToggleChat }) => {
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
      {onToggleChat && !chatOpen && (
        <button
          type="button"
          className="glass"
          aria-label="Open Touchstone AI agentic assistant"
          aria-expanded={Boolean(chatOpen)}
          onClick={onToggleChat}
          style={{
            minWidth: 44,
            minHeight: 44,
            padding: '0 16px',
            borderRadius: 999,
            border: '1px solid rgba(60, 203, 154, 0.55)',
            background: 'linear-gradient(135deg, rgba(60, 203, 154, 0.24), rgba(91, 140, 255, 0.24))',
            color: 'var(--text-100)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            fontWeight: 700,
            fontSize: 13,
            boxShadow: '0 8px 24px rgba(60, 203, 154, 0.2)'
          }}
        >
          <span aria-hidden="true" style={{ color: 'var(--mint)' }}>✦</span>
          <span>Ask AI</span>
        </button>
      )}
    </div>
  );
};
