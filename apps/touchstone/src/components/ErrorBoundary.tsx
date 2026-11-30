import React from 'react';

export function reportClientError(message: string, stack?: string): void {
  try {
    fetch('/api/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'error',
        path: typeof window !== 'undefined' ? window.location.pathname : '/',
        message,
        stack
      }),
      keepalive: true
    }).catch(() => {});
  } catch {
    // never throw from error reporter
  }
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(err: Error): State {
    return { hasError: true, message: err.message || 'Unexpected application error' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    reportClientError(error.message, info.componentStack || error.stack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container" style={{ paddingTop: 64, paddingBottom: 64 }}>
          <div className="glass" style={{ padding: 32, maxWidth: 600, margin: '0 auto' }} role="alert">
            <p className="eyebrow">Recovered error</p>
            <h1 style={{ margin: '0 0 12px', fontSize: 30 }}>Something went wrong.</h1>
            <p style={{ color: 'var(--text-78)', margin: '0 0 20px' }}>{this.state.message}</p>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
