import React, { useEffect, useRef, useState } from 'react';
import { BENCHMARK_SITES_DATASET, searchKnowledge } from '@touchstone/core';
import { ROUTE_META, type RouteId } from '../lib/routes';

interface SiteSearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: RouteId) => void;
}

export const SiteSearchModal: React.FC<SiteSearchModalProps> = ({ open, onClose, onNavigate }) => {
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const term = q.trim().toLowerCase();
  const pageMatches = (Object.entries(ROUTE_META) as Array<[RouteId, (typeof ROUTE_META)[RouteId]]>)
    .filter(([id]) => id !== 'not_found')
    .filter(([, m]) => !term || m.title.toLowerCase().includes(term) || m.description.toLowerCase().includes(term));

  const ruleMatches = searchKnowledge(term).slice(0, 5);
  const benchMatches = BENCHMARK_SITES_DATASET.filter(
    (b) => !term || b.domain.toLowerCase().includes(term) || b.category.toLowerCase().includes(term)
  ).slice(0, 3);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 550,
        background: 'rgba(11,13,16,0.72)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '80px 16px 16px'
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Site search"
        className="glass"
        style={{ width: 'min(640px, 100%)', padding: 24, maxHeight: '78vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <label htmlFor="global-site-search" className="sr-only">Search Touchstone</label>
          <input
            ref={inputRef}
            id="global-site-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search pages, MVP Profile 0.2 rules, or benchmarks…"
            style={{
              flex: 1,
              minHeight: 44,
              padding: '0 14px',
              borderRadius: 12,
              border: '1.5px solid rgba(255,255,255,0.28)',
              background: 'rgba(11,13,16,0.75)',
              color: '#FFFFFF',
              fontSize: 15
            }}
          />
          <button type="button" className="btn" onClick={onClose}>Close</button>
        </div>

        <div style={{ display: 'grid', gap: 14 }}>
          {pageMatches.length > 0 && (
            <div>
              <p className="eyebrow">Pages</p>
              <div style={{ display: 'grid', gap: 6 }}>
                {pageMatches.map(([id, m]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onNavigate(id);
                      onClose();
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: '1px solid rgba(255,255,255,0.14)',
                      background: 'rgba(255,255,255,0.05)',
                      color: 'var(--text-100)',
                      cursor: 'pointer'
                    }}
                  >
                    <strong>{m.breadcrumb}</strong>
                    <div style={{ fontSize: 12, color: 'var(--text-60)' }}>{m.path}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {ruleMatches.length > 0 && (
            <div>
              <p className="eyebrow">Spec Rules</p>
              <div style={{ display: 'grid', gap: 6 }}>
                {ruleMatches.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      onNavigate('docs');
                      onClose();
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: '1px solid rgba(255,255,255,0.14)',
                      background: 'rgba(255,255,255,0.05)',
                      color: 'var(--text-100)',
                      cursor: 'pointer'
                    }}
                  >
                    <span className="mono" style={{ color: 'var(--brass)', fontSize: 12 }}>{r.id}</span> · <strong>{r.title}</strong>
                  </button>
                ))}
              </div>
            </div>
          )}

          {benchMatches.length > 0 && (
            <div>
              <p className="eyebrow">Benchmark Profiles</p>
              <div style={{ display: 'grid', gap: 6 }}>
                {benchMatches.map((b) => (
                  <div
                    key={b.id}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 12,
                      border: '1px solid rgba(255,255,255,0.12)',
                      fontSize: 13
                    }}
                  >
                    <span className="mono">{b.domain}</span> · {b.category} ({b.typicalScore}/100)
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
