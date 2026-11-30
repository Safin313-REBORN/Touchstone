import React, { useEffect, useRef, useState } from 'react';
import { ROUTE_META, type RouteId } from '../lib/routes';

export type { RouteId };

interface NavbarProps {
  route: RouteId;
  onNavigate: (route: RouteId) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS: Array<{ id: RouteId; label: string }> = [
  { id: 'console', label: 'Audit' },
  { id: 'gauntlet', label: 'Gauntlet' },
  { id: 'passport', label: 'Passport' },
  { id: 'kit', label: 'Open kit' },
  { id: 'docs', label: 'Docs' }
];

export const Navbar: React.FC<NavbarProps> = ({ route, onNavigate, theme, onToggleTheme, onOpenSearch }) => {
  const [condensed, setCondensed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [highlight, setHighlight] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false
  });

  const linksRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const hamburgerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onScroll = () => setCondensed(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        hamburgerRef.current?.focus();
      }
      if (e.key === 'Tab' && sheetRef.current) {
        const focusables = sheetRef.current.querySelectorAll<HTMLElement>('a, button');
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    const firstBtn = sheetRef.current?.querySelector<HTMLElement>('button, a');
    firstBtn?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const moveHighlight = (el: HTMLElement | null) => {
    if (!el || !linksRef.current) return;
    const parentRect = linksRef.current.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    setHighlight({
      left: rect.left - parentRect.left,
      width: rect.width,
      visible: true
    });
  };

  const handleNav = (id: RouteId, e?: React.MouseEvent) => {
    e?.preventDefault();
    setMobileOpen(false);
    setHighlight((h) => ({ ...h, visible: false }));
    onNavigate(id);
  };

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="nav-shell">
        <nav
          className={`glass nav-pill${condensed ? ' condensed' : ''}`}
          aria-label="Primary navigation"
        >
          <a
            href="/"
            className="nav-brand"
            aria-label="Touchstone home"
            onClick={(e) => handleNav('landing', e)}
          >
            <svg width="28" height="28" viewBox="0 0 40 40" aria-hidden="true">
              <path
                d="M20 3l14 8v18l-14 8-14-8V11z"
                fill="#0B0D10"
                stroke="#C9A24B"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path
                d="M13 21l5 5 9-11"
                stroke="#3CCB9A"
                strokeWidth="3.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Touchstone</span>
          </a>

          <div
            className="nav-links"
            ref={linksRef}
            onMouseLeave={() => setHighlight((h) => ({ ...h, visible: false }))}
          >
            <span
              className="nav-highlight"
              aria-hidden="true"
              style={{
                width: `${highlight.width}px`,
                transform: `translate3d(${highlight.left}px, 0, 0)`,
                opacity: highlight.visible ? 1 : 0
              }}
            />
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={ROUTE_META[item.id].path}
                className="nav-link"
                aria-current={route === item.id ? 'page' : undefined}
                onMouseEnter={(e) => moveHighlight(e.currentTarget)}
                onFocus={(e) => moveHighlight(e.currentTarget)}
                onClick={(e) => handleNav(item.id, e)}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="btn"
              style={{ minWidth: 44, minHeight: 40, padding: '0 12px', fontSize: 13 }}
              aria-label="Search site"
              title="Search (Ctrl+K)"
              onClick={onOpenSearch}
            >
              Search
            </button>
            <button
              type="button"
              className="btn"
              style={{ minWidth: 44, minHeight: 40, padding: '0 12px', fontSize: 13 }}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-pressed={theme === 'light'}
              onClick={onToggleTheme}
            >
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
            <button
              type="button"
              className="nav-cta nav-desktop-cta"
              onClick={() => handleNav('console')}
            >
              Check a site
            </button>
            <button
              ref={hamburgerRef}
              type="button"
              className="nav-hamburger"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </nav>
      </header>

      {mobileOpen && (
        <div
          ref={sheetRef}
          className="mobile-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 18 }}>Touchstone</span>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setMobileOpen(false);
                hamburgerRef.current?.focus();
              }}
              aria-label="Close navigation menu"
            >
              Close
            </button>
          </div>
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={ROUTE_META[item.id].path}
              className="mobile-sheet-link"
              aria-current={route === item.id ? 'page' : undefined}
              onClick={(e) => handleNav(item.id, e)}
            >
              {item.label}
            </a>
          ))}
          <a
            href="/settings"
            className="mobile-sheet-link"
            aria-current={route === 'settings' ? 'page' : undefined}
            onClick={(e) => handleNav('settings', e)}
          >
            Settings &amp; Consent
          </a>
          <button
            type="button"
            className="btn white"
            style={{ marginTop: 8 }}
            onClick={() => handleNav('console')}
          >
            Check a site
          </button>
        </div>
      )}
    </>
  );
};
