import React, { useState } from 'react';
import { clearIntelDatabase } from '../lib/knowledgeStore';

export interface AuthUser {
  id: string;
  email: string;
  emailVerified: boolean;
}

interface AccountPageProps {
  user: AuthUser | null;
  onUserChange: (user: AuthUser | null) => void;
  onStartOnboarding: () => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({ user, onUserChange, onStartOnboarding }) => {
  const [tab, setTab] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verifyToken, setVerifyToken] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const postAuth = async (payload: Record<string, unknown>) => {
    setBusy(true);
    setStatus(null);
    try {
      const resp = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await resp.json();
      if (!resp.ok) {
        setStatus({ ok: false, msg: data.error || `Request failed (${resp.status})` });
        return null;
      }
      return data;
    } catch (err) {
      setStatus({ ok: false, msg: (err as Error).message });
      return null;
    } finally {
      setBusy(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'login') {
      const data = await postAuth({ action: 'login', email, password });
      if (data?.user) {
        onUserChange(data.user);
        setStatus({ ok: true, msg: `Signed in as ${data.user.email}.` });
      }
    } else if (tab === 'register') {
      const data = await postAuth({ action: 'register', email, password });
      if (data?.user) {
        onUserChange(data.user);
        if (data.verificationToken) setVerifyToken(data.verificationToken);
        setStatus({ ok: true, msg: data.message });
      }
    } else {
      const data = await postAuth({ action: 'request_reset', email });
      if (data?.resetToken) {
        setResetToken(data.resetToken);
        setStatus({ ok: true, msg: data.message });
      }
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = await postAuth({ action: 'verify_email', token: verifyToken });
    if (data?.verified && user) {
      onUserChange({ ...user, emailVerified: true });
      setStatus({ ok: true, msg: 'Email verified.' });
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = await postAuth({ action: 'reset_password', token: resetToken, newPassword });
    if (data?.ok) {
      setTab('login');
      setStatus({ ok: true, msg: data.message });
    }
  };

  const handleLogout = async () => {
    const data = await postAuth({ action: 'logout' });
    if (data?.ok) {
      onUserChange(null);
      setStatus({ ok: true, msg: 'Signed out.' });
    }
  };

  const handleDeleteAccount = async () => {
    const data = await postAuth({ action: 'delete_account' });
    if (data?.deleted) {
      await clearIntelDatabase(user?.id);
      onUserChange(null);
      setConfirmDelete(false);
      setStatus({ ok: true, msg: 'Account and scoped records deleted.' });
    }
  };

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 80 }}>
      <p className="eyebrow">Identity &amp; Row-Level Security</p>
      <h1 style={{ margin: '0 0 24px', fontSize: 38 }}>Account, Verification &amp; Access Control</h1>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="glass" style={{ padding: 28 }}>
          {user ? (
            <div style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <p className="eyebrow">Signed in</p>
                  <strong style={{ fontSize: 20 }}>{user.email}</strong>
                </div>
                <span className={`tag ${user.emailVerified ? 'ok' : 'warn'}`}>
                  {user.emailVerified ? 'Email verified' : 'Unverified'}
                </span>
              </div>
              <div className="mono" style={{ fontSize: 12, color: 'var(--text-60)' }}>
                RLS Owner ID: {user.id} (local &amp; server records scoped to this ID)
              </div>

              {!user.emailVerified && (
                <form onSubmit={handleVerifyEmail} style={{ display: 'grid', gap: 8, padding: 14, borderRadius: 14, background: 'rgba(255,255,255,0.05)' }}>
                  <label htmlFor="verify-token-in" style={{ fontSize: 13, fontWeight: 600 }}>Email verification token</label>
                  <input
                    id="verify-token-in"
                    type="text"
                    value={verifyToken}
                    onChange={(e) => setVerifyToken(e.target.value)}
                    required
                    style={{ minHeight: 40, padding: '0 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(11,13,16,0.75)', color: '#fff', fontSize: 12 }}
                  />
                  <button type="submit" className="btn primary" disabled={busy}>Verify Email</button>
                </form>
              )}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="btn" onClick={handleLogout} disabled={busy}>Sign out</button>
                <button type="button" className="btn" style={{ borderColor: 'var(--rose)', color: 'var(--rose)' }} onClick={() => setConfirmDelete(true)}>
                  Delete account
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
                {(['login', 'register', 'reset'] as const).map((t) => (
                  <button key={t} type="button" className={`btn${tab === t ? ' white' : ''}`} onClick={() => setTab(t)}>
                    {t === 'login' ? 'Sign in' : t === 'register' ? 'Create account' : 'Reset password'}
                  </button>
                ))}
              </div>

              <form onSubmit={handleAuthSubmit} style={{ display: 'grid', gap: 12 }}>
                <div>
                  <label htmlFor="auth-email" style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Email</label>
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    style={{ width: '100%', minHeight: 44, padding: '0 14px', borderRadius: 12, border: '1.5px solid rgba(255,255,255,0.25)', background: 'rgba(11,13,16,0.75)', color: '#fff', fontSize: 14 }}
                  />
                </div>
                {tab !== 'reset' && (
                  <div>
                    <label htmlFor="auth-pass" style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Password (8+ chars)</label>
                    <input
                      id="auth-pass"
                      type="password"
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      style={{ width: '100%', minHeight: 44, padding: '0 14px', borderRadius: 12, border: '1.5px solid rgba(255,255,255,0.25)', background: 'rgba(11,13,16,0.75)', color: '#fff', fontSize: 14 }}
                    />
                  </div>
                )}
                <button type="submit" className="btn primary" disabled={busy}>
                  {busy && <span className="spinner" aria-hidden="true" />}
                  {tab === 'login' ? 'Sign in' : tab === 'register' ? 'Create account' : 'Send reset token'}
                </button>
              </form>

              {tab === 'reset' && resetToken && (
                <form onSubmit={handleResetPassword} style={{ display: 'grid', gap: 10, marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.14)' }}>
                  <label htmlFor="reset-token-in" style={{ fontSize: 13, fontWeight: 600 }}>Reset token</label>
                  <input
                    id="reset-token-in"
                    type="text"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    required
                    style={{ minHeight: 40, padding: '0 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(11,13,16,0.75)', color: '#fff', fontSize: 12 }}
                  />
                  <label htmlFor="reset-new-pass" style={{ fontSize: 13, fontWeight: 600 }}>New password (8+ chars)</label>
                  <input
                    id="reset-new-pass"
                    type="password"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    style={{ minHeight: 40, padding: '0 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(11,13,16,0.75)', color: '#fff', fontSize: 14 }}
                  />
                  <button type="submit" className="btn primary" disabled={busy}>Update password</button>
                </form>
              )}
            </div>
          )}

          {status && (
            <p role={status.ok ? 'status' : 'alert'} style={{ margin: '14px 0 0', fontSize: 13, color: status.ok ? 'var(--mint)' : 'var(--rose)' }}>
              {status.msg}
            </p>
          )}
        </section>

        <section className="glass" style={{ padding: 28, display: 'grid', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 22 }}>Security &amp; Onboarding</h2>
          <p style={{ margin: 0, color: 'var(--text-78)', fontSize: 14 }}>
            Passwords are salted with <span className="mono">scrypt</span>, sessions use <span className="mono">HttpOnly</span>{' '}
            HMAC-SHA256 cookies, all API endpoints enforce sliding-window rate limits (<span className="mono">429</span>),
            and stored Passports enforce Row-Level Security (<span className="mono">ownerId</span> scoping).
          </p>
          <button type="button" className="btn" onClick={onStartOnboarding}>
            Replay 3-step Onboarding Tour
          </button>
        </section>
      </div>

      {confirmDelete && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 520, background: 'rgba(11,13,16,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="del-acc-title" className="glass" style={{ maxWidth: 420, width: '100%', padding: 24 }}>
            <h2 id="del-acc-title" style={{ margin: '0 0 8px', fontSize: 22 }}>Delete account permanently?</h2>
            <p style={{ margin: '0 0 18px', fontSize: 14, color: 'var(--text-78)' }}>
              This deletes your account and all Passports scoped to <span className="mono">{user?.id}</span>.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" className="btn" onClick={() => setConfirmDelete(false)}>Cancel</button>
              <button type="button" className="btn primary" onClick={handleDeleteAccount}>Confirm Delete Account</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
