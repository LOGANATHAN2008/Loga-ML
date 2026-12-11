import { Component } from 'react';

const CHUNK_RELOAD_KEY = 'lml_chunk_reload_at';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected application error.',
    };
  }

  componentDidCatch(error) {
    const msg = String(error?.message || error || '');
    const isChunkError =
      /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk/i.test(
        msg
      );
    if (isChunkError && typeof window !== 'undefined') {
      try {
        const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
        if (Date.now() - last > 10000) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
        }
      } catch {
        // ignore storage failure
      }
    }
  }

  handleHardReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      }
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter((n) => n.startsWith('workbox') || n.startsWith('lml-'))
            .map((n) => caches.delete(n))
        );
      }
    } catch {
      // ignore cleanup failures
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-md w-full rounded-2xl border border-blue-200 bg-white p-8 shadow-lg space-y-4">
          <h1 className="font-heading text-xl font-bold text-slate-900">
            Something went wrong
          </h1>
          <p className="text-xs text-slate-600 break-words rounded-xl bg-slate-50 p-3 border border-slate-200">
            {this.state.errorMessage}
          </p>
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={this.handleHardReload}
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Reload Page
            </button>
            <a
              href="/"
              className="rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
            >
              Go Home
            </a>
          </div>
        </div>
      </div>
    );
  }
}
