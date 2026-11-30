import React, { useEffect, useRef } from 'react';

export interface ConsentPromptRequest {
  origin: string;
  url: string;
  purpose: string;
}

interface ConsentModalProps {
  request: ConsentPromptRequest | null;
  onDecision: (allowed: boolean) => void;
}

export const ConsentModal: React.FC<ConsentModalProps> = ({ request, onDecision }) => {
  const denyRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!request) return;
    denyRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDecision(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [request, onDecision]);

  if (!request) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 500,
        background: 'rgba(11, 13, 16, 0.78)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="consent-title"
        style={{
          maxWidth: 560,
          width: '100%',
          background: '#F6F2E7',
          color: '#17202A',
          borderRadius: 24,
          padding: '28px 30px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45), 0 0 0 2px #C9A24B'
        }}
      >
        <p className="eyebrow" style={{ color: '#8A6A17' }}>Permission needed</p>
        <h2 id="consent-title" style={{ margin: '0 0 12px', fontSize: 28, lineHeight: 1.15 }}>
          Contact {request.origin}?
        </h2>
        <p style={{ margin: '0 0 14px', fontSize: 16 }}>
          {request.purpose}:{' '}
          <span className="mono" style={{ fontSize: 13, wordBreak: 'break-all' }}>
            {request.url}
          </span>
        </p>
        <div
          style={{
            margin: '16px 0 22px',
            padding: '12px 14px',
            border: '1.5px solid #CFC8B4',
            borderRadius: 12,
            fontSize: 14,
            background: '#FBF8F0'
          }}
        >
          <strong>What will be sent:</strong> a plain GET request. No cookies. No API key. No data from other sites.
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button
            ref={denyRef}
            type="button"
            className="btn"
            style={{ borderColor: '#17202A', color: '#17202A', background: 'transparent' }}
            onClick={() => onDecision(false)}
          >
            Deny
          </button>
          <button
            type="button"
            className="btn"
            style={{ borderColor: '#17202A', background: '#17202A', color: '#F6F2E7' }}
            onClick={() => onDecision(true)}
          >
            Allow for this session
          </button>
        </div>
      </div>
    </div>
  );
};
