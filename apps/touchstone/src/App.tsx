import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { GraphAnalysis, PassportReport } from '@touchstone/core';
import { LiquidBackground } from './components/LiquidBackground';
import { Navbar, type RouteId } from './components/Navbar';
import { ConsentModal, type ConsentPromptRequest } from './components/ConsentModal';
import { CookieBanner } from './components/CookieBanner';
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
import { ConsolePage } from './pages/ConsolePage';
import { GauntletPage } from './pages/GauntletPage';
import { PassportPage } from './pages/PassportPage';
import { SettingsPage } from './pages/SettingsPage';
import { DocsKitPage } from './pages/DocsKitPage';
import { LegalTrustPage } from './pages/LegalTrustPage';

function getInitialRoute(): RouteId {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (['console', 'gauntlet', 'passport', 'kit', 'docs', 'settings', 'legal'].includes(hash)) {
    return hash as RouteId;
  }
  if (['privacy', 'terms', 'cookies', 'deletion'].includes(hash)) {
    return 'legal';
  }
  return 'landing';
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<RouteId>(getInitialRoute);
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
    listIntelPassports().then((items) => setIntelCount(items.length)).catch(() => {});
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
    const onHash = () => setRoute(getInitialRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((next: RouteId) => {
    setRoute(next);
    window.location.hash = next === 'landing' ? '#/' : `#/${next}`;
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
      window.location.hash = '#/console';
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
        savePassportToIntelDb(res.report).then(() => listIntelPassports().then((items) => setIntelCount(items.length))).catch(() => {});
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
      <LiquidBackground metaballs={metaballs} />
      <div className="page-shell">
        <Navbar route={route} onNavigate={navigate} />

        <div id="main-content" style={{ flex: 1 }}>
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
        </div>

        <footer className="container no-print" style={{ paddingTop: 24, paddingBottom: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, color: 'var(--text-78)', fontSize: 13, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <span>Touchstone · Open Agentic Web · Apache-2.0 · Free, no hidden fees</span>
          <nav aria-label="Legal and compliance" style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            {[
              { id: 'privacy', label: 'Privacy Policy' },
              { id: 'terms', label: 'Terms' },
              { id: 'cookies', label: 'Cookies' },
              { id: 'legal', label: 'Refunds & Trust' },
              { id: 'deletion', label: 'Data Deletion' }
            ].map((l) => (
              <a
                key={l.id}
                href={`#/${l.id}`}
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

      <CookieBanner onNavigate={navigate} />
      <ConsentModal request={consentPrompt} onDecision={handleConsentDecision} />
    </>
  );
};
