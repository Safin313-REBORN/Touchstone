import React from 'react';
import { ROUTE_META, type RouteId } from '../lib/routes';

interface BreadcrumbsProps {
  route: RouteId;
  onNavigate: (route: RouteId) => void;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ route, onNavigate }) => {
  if (route === 'landing') return null;

  const meta = ROUTE_META[route];

  return (
    <nav aria-label="Breadcrumb" className="container no-print" style={{ paddingTop: 24 }}>
      <ol
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 13,
          color: 'var(--text-60)'
        }}
      >
        <li>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('landing');
            }}
            style={{ color: 'var(--text-78)', textDecoration: 'underline' }}
          >
            Home
          </a>
        </li>
        <li aria-hidden="true">/</li>
        <li aria-current="page" style={{ color: 'var(--text-100)', fontWeight: 600 }}>
          {meta.breadcrumb}
        </li>
      </ol>
    </nav>
  );
};
