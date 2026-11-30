import React, { useState } from 'react';
import type { RouteId } from '../lib/routes';

const ONBOARDING_KEY = 'touchstone_onboarding_done_v1';

interface OnboardingModalProps {
  forceOpen?: boolean;
  isLanding?: boolean;
  onCloseForce?: () => void;
  onNavigate: (route: RouteId) => void;
}

const STEPS = [
  {
    title: '1. Audit any open agentic site',
    body: 'Paste a URL on the Landing page or /audit. Scout asks for session consent before contacting any third-party origin, then Auditor and Prober run deterministic & 18-signature heuristic checks.',
    ctaLabel: 'Open Audit Console',
    route: 'console' as RouteId
  },
  {
    title: '2. Attack a runtime with the Gauntlet',
    body: 'Run 9 static fixtures (1 valid, 8 hostile) on /gauntlet to verify that cycles, invalid front_man, key-hunter prompts, and denied origins fail closed.',
    ctaLabel: 'Open Gauntlet',
    route: 'gauntlet' as RouteId
  },
  {
    title: '3. Issue & verify an Ed25519 Passport',
    body: 'Notary hashes the manifest, network, and links bytes with SHA-256 and signs the Passport in your browser. Export or verify any Passport on /passport.',
    ctaLabel: 'Open Passport',
    route: 'passport' as RouteId
  }
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ forceOpen, isLanding, onCloseForce, onNavigate }) => {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(ONBOARDING_KEY) === '1';
    } catch {
      return true;
    }
  });
  const [step, setStep] = useState(0);

  const visible = forceOpen || (Boolean(isLanding) && !dismissed);
  if (!visible) return null;

  const close = () => {
    try {
      localStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      // ignore
    }
    setDismissed(true);
    onCloseForce?.();
  };

  const current = STEPS[step];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 530,
        background: 'rgba(11,13,16,0.72)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
      }}
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboard-title"
        className="glass"
        style={{ maxWidth: 520, width: '100%', padding: 28 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span className="eyebrow" style={{ margin: 0 }}>Welcome to Touchstone · Step {step + 1} of 3</span>
          <button type="button" className="btn" style={{ minHeight: 36, padding: '0 12px', fontSize: 12 }} onClick={close}>
            Skip
          </button>
        </div>
        <h2 id="onboard-title" style={{ margin: '0 0 10px', fontSize: 26 }}>{current.title}</h2>
        <p style={{ margin: '0 0 22px', color: 'var(--text-78)', fontSize: 15 }}>{current.body}</p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            onClick={() => {
              onNavigate(current.route);
              close();
            }}
          >
            {current.ctaLabel}
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            {step > 0 && (
              <button type="button" className="btn" onClick={() => setStep((s) => s - 1)}>
                Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button type="button" className="btn primary" onClick={() => setStep((s) => s + 1)}>
                Next
              </button>
            ) : (
              <button type="button" className="btn primary" onClick={close}>
                Finish
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
