import React, { useState } from 'react';
import {
  deleteByokProfile,
  saveByokProfile,
  type ByokProfile,
  type ConsentRecord,
  type InferenceMode
} from '../lib/runtimeClient';

interface SettingsPageProps {
  byok: ByokProfile;
  onChangeByok: (profile: ByokProfile) => void;
  consentLog: ConsentRecord[];
  metaballs: boolean;
  onToggleMetaballs: (val: boolean) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  byok,
  onChangeByok,
  consentLog,
  metaballs,
  onToggleMetaballs
}) => {
  const [draft, setDraft] = useState<ByokProfile>(byok);
  const [formConsent, setFormConsent] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [testing, setTesting] = useState(false);

  const utmData = (() => {
    try {
      const raw = sessionStorage.getItem('touchstone_utm_v1');
      return raw ? (JSON.parse(raw) as Record<string, string>) : null;
    } catch {
      return null;
    }
  })();

  const handleTestConnection = async () => {
    if (!draft.routerUrl) {
      setStatusMsg({ ok: false, text: 'Enter a Router base URL first.' });
      return;
    }
    setTesting(true);
    setStatusMsg(null);
    const t0 = performance.now();
    try {
      const headers: Record<string, string> = {};
      if (draft.apiKey) headers.Authorization = `Bearer ${draft.apiKey}`;
      const resp = await fetch(`${draft.routerUrl.replace(/\/$/, '')}/models`, {
        method: 'GET',
        headers,
        credentials: 'omit'
      });
      const ms = Math.round(performance.now() - t0);
      setStatusMsg({
        ok: resp.ok,
        text: resp.ok
          ? `Router reachable (HTTP ${resp.status} in ${ms} ms).`
          : `Router responded HTTP ${resp.status} in ${ms} ms.`
      });
    } catch (err) {
      setStatusMsg({ ok: false, text: `Connection failed: ${(err as Error).message}` });
    } finally {
      setTesting(false);
    }
  };

  const setMode = (mode: InferenceMode) => {
    const next = { ...draft, mode };
    setDraft(next);
    saveByokProfile(next);
    onChangeByok(next);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveByokProfile(draft);
    onChangeByok(draft);
    setStatusMsg({ ok: true, text: 'Saved in this origin’s localStorage.' });
  };

  const handleDelete = () => {
    deleteByokProfile();
    const reset: ByokProfile = {
      mode: 'mock',
      routerUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini',
      apiKey: ''
    };
    setDraft(reset);
    onChangeByok(reset);
    setConfirmDeleteOpen(false);
    setStatusMsg({ ok: true, text: 'Deleted stored BYOK profile.' });
  };

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <p className="eyebrow">Model &amp; Privacy Controls</p>
      <h1 style={{ margin: '0 0 24px', fontSize: 38 }}>BYOK Settings &amp; Consent Log</h1>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="glass" style={{ padding: 28 }}>
          <h2 style={{ margin: '0 0 8px', fontSize: 24 }}>Bring your own model (optional)</h2>
          <p style={{ margin: '0 0 18px', color: 'var(--text-78)', fontSize: 15 }}>
            Touchstone works with no API key: every check is deterministic code. Add a router to get plain-language
            explanations of findings.
          </p>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }} role="group" aria-label="Inference mode">
            {([
              { id: 'none', label: 'No model' },
              { id: 'byok', label: 'My own router' },
              { id: 'mock', label: 'Site default (mock)' }
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                className={`btn${draft.mode === m.id ? ' white' : ''}`}
                onClick={() => setMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSave} style={{ display: 'grid', gap: 14 }}>
            <div>
              <label htmlFor="byok-router" style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>
                Router base URL
              </label>
              <input
                id="byok-router"
                type="url"
                value={draft.routerUrl}
                onChange={(e) => setDraft({ ...draft, routerUrl: e.target.value })}
                style={{
                  width: '100%',
                  minHeight: 44,
                  padding: '0 14px',
                  borderRadius: 12,
                  border: '1.5px solid rgba(255,255,255,0.25)',
                  background: 'rgba(11,13,16,0.75)',
                  color: '#FFFFFF',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: 13
                }}
              />
            </div>
            <div>
              <label htmlFor="byok-model" style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>
                Model
              </label>
              <input
                id="byok-model"
                type="text"
                value={draft.model}
                onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                style={{
                  width: '100%',
                  minHeight: 44,
                  padding: '0 14px',
                  borderRadius: 12,
                  border: '1.5px solid rgba(255,255,255,0.25)',
                  background: 'rgba(11,13,16,0.75)',
                  color: '#FFFFFF',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: 13
                }}
              />
            </div>
            <div>
              <label htmlFor="byok-key" style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>
                API key
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="byok-key"
                  type={showKey ? 'text' : 'password'}
                  value={draft.apiKey}
                  onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                  placeholder="Enter your router API key"
                  style={{
                    flex: 1,
                    minHeight: 44,
                    padding: '0 14px',
                    borderRadius: 12,
                    border: '1.5px solid rgba(255,255,255,0.25)',
                    background: 'rgba(11,13,16,0.75)',
                    color: '#FFFFFF',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: 13
                  }}
                />
                <button
                  type="button"
                  className="btn"
                  aria-pressed={showKey}
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                  onClick={() => setShowKey((s) => !s)}
                >
                  {showKey ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, color: 'var(--text-78)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={formConsent}
                onChange={(e) => setFormConsent(e.target.checked)}
                required
                style={{ minWidth: 18, minHeight: 18, marginTop: 2 }}
              />
              <span>
                I am 13+ (or 16+ in EEA) and explicitly consent to storing only this necessary configuration in my
                browser&apos;s localStorage.
              </span>
            </label>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              <button type="submit" className="btn primary" disabled={!formConsent}>Save on this device</button>
              <button type="button" className="btn" onClick={handleTestConnection} disabled={testing}>
                {testing && <span className="spinner" aria-hidden="true" />}
                {testing ? 'Testing…' : 'Test connection'}
              </button>
              <button type="button" className="btn" onClick={() => setConfirmDeleteOpen(true)}>Delete profile</button>
            </div>
            {statusMsg && (
              <p role={statusMsg.ok ? 'status' : 'alert'} style={{ margin: 0, fontSize: 13, color: statusMsg.ok ? 'var(--mint)' : 'var(--rose)' }}>
                {statusMsg.text}
              </p>
            )}
          </form>

          <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid rgba(255,255,255,0.14)', display: 'grid', gap: 8 }}>
            <strong>Where your key goes</strong>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
              <span style={{ color: 'var(--text-78)' }}>Your selected router</span>
              <span className="tag ok">receives it</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
              <span style={{ color: 'var(--text-78)' }}>Sites you audit &amp; peers</span>
              <span className="tag bad">never</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
              <span style={{ color: 'var(--text-78)' }}>URLs, prompts, traces, Passports</span>
              <span className="tag bad">never</span>
            </div>
          </div>
        </section>

        <div style={{ display: 'grid', gap: 20 }}>
          <section className="glass" style={{ padding: 28 }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 24 }}>Consent log · this session</h2>
            <p style={{ margin: '0 0 16px', color: 'var(--text-78)', fontSize: 14 }}>
              Every third-party origin contact requires explicit approval naming origin and purpose.
            </p>
            <div style={{ display: 'grid', gap: 10 }}>
              {consentLog.length === 0 ? (
                <p style={{ color: 'var(--text-60)', margin: 0 }}>No third-party origins contacted yet in this session.</p>
              ) : (
                consentLog.map((c, idx) => (
                  <div
                    key={`${c.origin}-${idx}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 14px',
                      borderRadius: 14,
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.12)'
                    }}
                  >
                    <div>
                      <div className="mono" style={{ fontSize: 13 }}>{c.origin}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-60)' }}>{c.purpose}</div>
                    </div>
                    <span className={`tag ${c.decision === 'approved' ? 'ok' : 'bad'}`}>{c.decision}</span>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="glass" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 20 }}>Background motion variant</h2>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 14 }}>
              <input
                type="checkbox"
                checked={metaballs}
                onChange={(e) => onToggleMetaballs(e.target.checked)}
              />
              Enable experimental &lt;canvas&gt; metaball background (default off)
            </label>
            {utmData && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.12)', fontSize: 12, color: 'var(--text-60)' }}>
                <strong>Session UTM parameters (local only):</strong>{' '}
                <span className="mono">{JSON.stringify(utmData)}</span>
              </div>
            )}
          </section>
        </div>
      </div>

      {confirmDeleteOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 520,
            background: 'rgba(11,13,16,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="confirm-del-title" className="glass" style={{ maxWidth: 420, width: '100%', padding: 24 }}>
            <h2 id="confirm-del-title" style={{ margin: '0 0 8px', fontSize: 22 }}>Delete BYOK profile?</h2>
            <p style={{ margin: '0 0 18px', fontSize: 14, color: 'var(--text-78)' }}>
              This removes your saved router URL, model, and API key from this browser&apos;s localStorage.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" className="btn" onClick={() => setConfirmDeleteOpen(false)}>Cancel</button>
              <button type="button" className="btn primary" onClick={handleDelete}>Confirm delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
