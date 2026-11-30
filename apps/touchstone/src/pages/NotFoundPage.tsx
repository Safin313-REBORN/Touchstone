import React from 'react';
import type { RouteId } from '../lib/routes';

interface NotFoundPageProps {
  onNavigate: (route: RouteId) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onNavigate }) => {
  return (
    <div className="container" style={{ paddingTop: 48, paddingBottom: 80 }}>
      <section className="glass" style={{ padding: 40, maxWidth: 680, margin: '0 auto' }}>
        <p className="eyebrow">404 · Not Found</p>
        <h1 style={{ margin: '0 0 12px', fontSize: 40 }}>This page does not exist.</h1>
        <p style={{ color: 'var(--text-78)', margin: '0 0 24px', fontSize: 16 }}>
          The URL you requested is not part of Touchstone. Use the links below to inspect an agentic site, run the
          9-fixture Gauntlet, or explore the Open Kit.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a
            href="/"
            className="btn primary"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('landing');
            }}
          >
            Return Home
          </a>
          <a
            href="/audit"
            className="btn"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('console');
            }}
          >
            Audit Console
          </a>
          <a
            href="/gauntlet"
            className="btn"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('gauntlet');
            }}
          >
            Runtime Gauntlet
          </a>
          <a
            href="/docs"
            className="btn"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('docs');
            }}
          >
            Docs &amp; Knowledge
          </a>
        </div>
      </section>
    </div>
  );
};
