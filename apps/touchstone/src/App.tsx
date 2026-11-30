import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { GraphAnalysis, PassportReport } from '@touchstone/core';
import { LiquidBackground } from './components/LiquidBackground';
import { Navbar, type RouteId } from './components/Navbar';
import { Breadcrumbs } from './components/Breadcrumbs';
import { ConsentModal, type ConsentPromptRequest } from './components/ConsentModal';
import { CookieBanner } from './components/CookieBanner';
import { ScrollProgress } from './components/ScrollProgress';
import { FloatingControls } from './components/FloatingControls';
import { SiteSearchModal } from './components/SiteSearchModal';
import { OnboardingModal } from './components/OnboardingModal';
import { reportClientError } from './components/ErrorBoundary';
import { parseLocationToRoute, ROUTE_META, SITE_ORIGIN } from './lib/routes';
import {
  clearAuditHistory,
  loadAuditHistory,
  loadByokProfile,
  runLiveAudit,
  saveAuditHistoryEntry,
  type AuditHistoryEntry,
  type AuditStep,
  type ByokProfile,
  type ConsentRecord
} from './lib/runtimeClient';
import { listIntelPassports, savePassportToIntelDb } from './lib/knowledgeStore';
import { LandingPage } from './pages/LandingPage';
import type { AuthUser } from './pages/AccountPage';

const ConsolePage = lazy(() => import('./pages/ConsolePage').then((m) => ({ default: m.ConsolePage })));
const GauntletPage = lazy(() => import('./pages/GauntletPage').then((m) => ({ default: m.GauntletPage })));
const PassportPage = lazy(() => import('./pages/PassportPage').then((m) => ({ default: m.PassportPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const DocsKitPage = lazy(() => import('./pages/DocsKitPage').then((m) => ({ default: m.DocsKitPage })));
const LegalTrustPage = lazy(() => import('./pages/LegalTrustPage').then((m) => ({ default: m.LegalTrustPage })));
const AccountPage = lazy(() => import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const AgentChatbot = lazy(() => import('./components/AgentChatbot').then((m) => ({ default: m.AgentChatbot })));

function getInitialRoute(): RouteId {
  return parseLocationToRoute(window.location.pathname, window.location.hash);
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<RouteId>(getInitialRoute);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('touchstone_theme_v1') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [metaballs, setMetaballs] = useState(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('metaballs') === '1'
  );
  const [targetUrl, setTargetUrl] = useState(() =>
    typeof window !== 'undefined' ? `${window.location.origin}/agents/touchstone_desk` : ''
  );
  const [fixturesOrigin, setFixturesOrigin] = useState(() =>
    typeof window !== 'undefined' && (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')
      ? 'http://127.0.0.1:4174'
      : 'https://touchstone-fixtures.vercel.app'
  );
  const [byok, setByok] = useState<ByokProfile>(() => loadByokProfile());
  const [running, setRunning] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [report, setReport] = useState<PassportReport | null>(null);
  const [graph, setGraph] = useState<GraphAnalysis | undefined>(undefined);
  const [pinChanged, setPinChanged] = useState<boolean | null>(null);
  const [history, setHistory] = useState<AuditHistoryEntry[]>(() => loadAuditHistory());
  const [intelCount, setIntelCount] = useState(0);
  const [explanation, setExplanation] = useState('');

  useEffect(() => {
    const owner = authUser?.id || 'anonymous';
    listIntelPassports(owner).then((items) => setIntelCount(items.length)).catch(() => {});
  }, [authUser?.id]);

  useEffect(() => {
    fetch('/api/auth').then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (d?.authenticated && d.user) setAuthUser(d.user);
    }).catch(() => {});

    const onErr = (e: ErrorEvent) => reportClientError(e.message, e.error?.stack);
    const onRej = (e: PromiseRejectionEvent) => reportClientError(String(e.reason));
    window.addEventListener('error', onErr);
    window.addEventListener('unhandledrejection', onRej);
    return () => {
      window.removeEventListener('error', onErr);
      window.removeEventListener('unhandledrejection', onRej);
    };
  }, []);
  const [steps, setSteps] = useState<AuditStep[]>([
    { agent: 'Scout', status: 'wait', detail: 'Waiting for target URL' },
    { agent: 'Auditor', status: 'wait', detail: 'Waiting for manifest & network bytes' },
    { agent: 'Prober', status: 'wait', detail: 'Waiting to scan agent instructions' },
    { agent: 'Notary', status: 'wait', detail: 'Waiting to hash and sign Passport' }
  ]);
  const [consentLog, setConsentLog] = useState<ConsentRecord[]>([]);
  const sessionDecisionsRef = useRef<Map<string, 'approved' | 'denied'>>(new Map());

  const [consentPrompt, setConsentPrompt] = useState<ConsentPromptRequest | null>(null);
  const consentResolverRef = useRef<((allowed: boolean) => void) | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('touchstone_theme_v1', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
    const captured: Record<string, string> = {};
    for (const k of utmKeys) {
      const v = params.get(k);
      if (v) captured[k] = v;
    }
    if (Object.keys(captured).length > 0) {
      try {
        sessionStorage.setItem('touchstone_utm_v1', JSON.stringify(captured));
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((s) => !s);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(getInitialRoute());
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, []);

  useEffect(() => {
    const meta = ROUTE_META[route];
    document.title = meta.title;
    const canonicalUrl = `${SITE_ORIGIN}${meta.path}`;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.description);
    const canonEl = document.querySelector('link[rel="canonical"]');
    if (canonEl) canonEl.setAttribute('href', canonicalUrl);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', meta.title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', meta.description);
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', canonicalUrl);

    let robotsEl = document.querySelector('meta[name="robots"]');
    if (route === 'not_found') {
      if (!robotsEl) {
        robotsEl = document.createElement('meta');
        robotsEl.setAttribute('name', 'robots');
        document.head.appendChild(robotsEl);
      }
      robotsEl.setAttribute('content', 'noindex, follow');
    } else if (robotsEl) {
      robotsEl.remove();
    }

    // First-party privacy-respecting pageview analytics
    try {
      fetch('/api/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'pageview', path: meta.path }),
        keepalive: true
      }).catch(() => {});
    } catch {
      // ignore
    }
  }, [route]);

  const navigate = useCallback((next: RouteId) => {
    setRoute(next);
    const targetPath = ROUTE_META[next].path;
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const requestConsent = useCallback((origin: string, url: string, purpose: string) => {
    return new Promise<boolean>((resolve) => {
      consentResolverRef.current = resolve;
      setConsentPrompt({ origin, url, purpose });
    });
  }, []);

  const handleConsentDecision = useCallback((allowed: boolean) => {
    setConsentPrompt(null);
    consentResolverRef.current?.(allowed);
    consentResolverRef.current = null;
  }, []);

  const handleRunAudit = useCallback(
    async (url: string) => {
      setTargetUrl(url);
      setRoute('console');
      if (window.location.pathname !== '/audit') {
        window.history.pushState(null, '', '/audit');
      }
      setRunning(true);
      setAuditError(null);
      try {
        const res = await runLiveAudit(
          url,
          byok,
          sessionDecisionsRef.current,
          consentLog,
          {
            requestConsent,
            onStep: setSteps,
            onOriginsChange: setConsentLog
          }
        );
        setReport(res.report);
        setGraph(res.graph);
        const saved = saveAuditHistoryEntry(res.report);
        setHistory(saved.history);
        setPinChanged(saved.pinChanged);
        savePassportToIntelDb(res.report, authUser?.id || 'anonymous')
          .then(() => listIntelPassports(authUser?.id || 'anonymous').then((items) => setIntelCount(items.length)))
          .catch(() => {});
        setExplanation(res.explanation);
      } catch (err) {
        setAuditError((err as Error).message);
      } finally {
        setRunning(false);
      }
    },
    [byok, consentLog, requestConsent]
  );

  return (
    <>
      <ScrollProgress />
      <LiquidBackground metaballs={metaballs} />
      <div className="page-shell">
        <Navbar
          route={route}
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <div id="main-content" style={{ flex: 1 }}>
          <Breadcrumbs route={route} onNavigate={navigate} />
          <Suspense
            fallback={
              <div className="container" style={{ paddingTop: 48 }}>
                <div className="glass" style={{ padding: 24 }}>
                  Loading…
                </div>
              </div>
            }
          >
            {route === 'landing' && (
              <LandingPage onNavigate={navigate} onStartAudit={handleRunAudit} />
            )}
            {route === 'console' && (
              <ConsolePage
                targetUrl={targetUrl}
                onChangeTargetUrl={setTargetUrl}
                onRunAudit={handleRunAudit}
                running={running}
                error={auditError}
                steps={steps}
                report={report}
                graph={graph}
                pinChanged={pinChanged}
                history={history}
                intelCount={intelCount}
                onClearHistory={() => {
                  clearAuditHistory();
                  setHistory([]);
                }}
                explanation={explanation}
                origins={consentLog}
                byok={byok}
                onNavigate={navigate}
              />
            )}
            {route === 'gauntlet' && (
              <GauntletPage
                fixturesOrigin={fixturesOrigin}
                onChangeFixturesOrigin={setFixturesOrigin}
              />
            )}
            {route === 'passport' && (
              <PassportPage report={report} onNavigate={navigate} />
            )}
            {route === 'settings' && (
              <SettingsPage
                byok={byok}
                onChangeByok={setByok}
                consentLog={consentLog}
                metaballs={metaballs}
                onToggleMetaballs={setMetaballs}
              />
            )}
            {(route === 'kit' || route === 'docs') && (
              <DocsKitPage mode={route} onNavigate={navigate} />
            )}
            {route === 'legal' && (
              <LegalTrustPage
                onDataDeleted={() => {
                  setHistory([]);
                  setIntelCount(0);
                  setByok(loadByokProfile());
                }}
              />
            )}
            {route === 'account' && (
              <AccountPage
                user={authUser}
                onUserChange={setAuthUser}
                onStartOnboarding={() => setOnboardingOpen(true)}
              />
            )}
            {route === 'not_found' && (
              <NotFoundPage onNavigate={navigate} />
            )}
          </Suspense>
        </div>

        <footer className="container no-print" style={{ paddingTop: 24, paddingBottom: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, color: 'var(--text-78)', fontSize: 13, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <span>© 2026 Touchstone · Open Agentic Web · Apache-2.0 · Free, no hidden fees · Last updated: 30 Nov 2026</span>
          <nav aria-label="Legal and account" style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <a
              href="/account"
              onClick={(e) => {
                e.preventDefault();
                navigate('account');
              }}
              style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', textDecoration: 'underline' }}
            >
              {authUser ? `Account (${authUser.email})` : 'Account'}
            </a>
            {[
              { id: 'privacy', label: 'Privacy Policy' },
              { id: 'terms', label: 'Terms' },
              { id: 'cookies', label: 'Cookies' },
              { id: 'legal', label: 'Refunds & Trust' },
              { id: 'deletion', label: 'Data Deletion' }
            ].map((l) => (
              <a
                key={l.id}
                href={`/${l.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate('legal');
                }}
                style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', textDecoration: 'underline' }}
              >
                {l.label}
              </a>
            ))}
          </nav>
        </footer>
      </div>

      <FloatingControls chatOpen={chatOpen} onToggleChat={() => setChatOpen((o) => !o)} />
      <Suspense fallback={null}>
        {chatOpen && (
          <AgentChatbot
            open={chatOpen}
            onClose={() => setChatOpen(false)}
            currentRoute={route}
            report={report || undefined}
            graph={graph}
            byok={byok}
            onNavigate={navigate}
            onStartAudit={handleRunAudit}
          />
        )}
      </Suspense>
      <OnboardingModal forceOpen={onboardingOpen} isLanding={route === 'landing'} onCloseForce={() => setOnboardingOpen(false)} onNavigate={navigate} />
      <SiteSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} onNavigate={navigate} />
      <CookieBanner onNavigate={navigate} />
      <ConsentModal request={consentPrompt} onDecision={handleConsentDecision} />
    </>
  );
};
