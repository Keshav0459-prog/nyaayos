import React from 'react';
import { AlertTriangle, RefreshCw, Home, ShieldCheck } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Keep exception details out of browser consoles to reduce accidental data disclosure.
  }

  handleReset = () => {
    this.setState({ hasError: false });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.hash = '';
      window.location.reload();
    }
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onNavigate) {
      this.props.onNavigate('screen-1-homepage');
    } else {
      window.location.href = '/';
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[500px] w-full flex items-center justify-center p-6 bg-canvas">
          <div className="max-w-lg w-full bg-surface rounded-2xl shadow-lg border border-surface-border p-6 sm:p-8 space-y-6 text-center">
            <div className="w-14 h-14 bg-amber-50 border border-amber-200 text-amber-700 rounded-2xl mx-auto flex items-center justify-center shadow-sm">
              <AlertTriangle className="w-7 h-7" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-secondary bg-surface-subtle px-2.5 py-1 rounded-full border border-surface-border">
                Workspace
              </span>
              <h2 className="font-serif text-2xl font-bold text-text-primary">
                We couldn’t load this page
              </h2>
              <p className="text-xs text-text-secondary leading-relaxed max-w-sm mx-auto">
                Something went wrong. Please try again or return to the home page.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-primary hover:bg-brand-dark text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-[0.98]"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Retry View</span>
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-surface hover:bg-surface-subtle text-text-primary border border-surface-border text-xs font-semibold rounded-xl transition-all active:scale-[0.98]"
              >
                <Home className="w-4 h-4 text-text-secondary" aria-hidden="true" />
                <span>Return to Home</span>
              </button>
            </div>

            <div className="pt-2 border-t border-surface-border flex items-center justify-center gap-1.5 text-[11px] text-text-secondary">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              <span>NyaayOS workspace</span>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}


