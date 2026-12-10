import { Component, type ReactNode } from 'react';

/**
 * If something breaks while drawing the app, say so plainly and offer a way
 * out, rather than leaving a blank page. The library itself is untouched.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main
        style={{
          maxWidth: '32rem',
          margin: '0 auto',
          padding: 'var(--space-7) var(--space-4)',
          color: 'var(--room-ink)',
          display: 'grid',
          gap: 'var(--space-4)',
        }}
      >
        <h1 style={{ fontFamily: 'var(--font-text)', fontWeight: 420, fontSize: 'var(--step-24)' }}>
          My Library couldn’t open.
        </h1>
        <p>
          Your books are still saved in this browser. Reload to try again. If you’re in a private window, open the app
          in a normal one: private windows may not let it store anything.
        </p>
        <p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              minHeight: 44,
              padding: '0 var(--space-5)',
              border: 0,
              borderRadius: 999,
              background: 'var(--candle)',
              color: 'var(--room)',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reload
          </button>
        </p>
      </main>
    );
  }
}
