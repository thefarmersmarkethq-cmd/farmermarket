import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // In a real application, you would log the error to an error reporting service like Sentry
    console.error("ErrorBoundary caught an error", error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-background px-6 text-center text-on-surface">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-level-2 border border-outline-variant/30 text-left animate-in fade-in duration-300">
            {/* Header / Icon */}
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-error/10 text-error flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                  <line x1="12" y1="9" x2="12" y2="13"></line>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
              </div>
              <div>
                <h2 className="font-display font-black text-xl text-on-surface tracking-tight">Something Went Wrong</h2>
                <p className="font-body text-xs text-on-surface-variant font-medium">The application encountered an unexpected error.</p>
              </div>
            </div>

            {/* Error Message */}
            <div className="bg-background rounded-2xl p-4 mb-6 border border-outline-variant/30 overflow-auto max-h-[120px] font-mono text-xs text-error font-medium">
              {this.state.error && this.state.error.toString()}
            </div>

            {/* Recovery Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={this.handleReload}
                className="flex-1 px-5 py-3.5 rounded-2xl bg-secondary-container text-primary font-body text-sm font-bold active:scale-95 transition-all outline-none border-none cursor-pointer text-center"
              >
                Reload Application
              </button>
              <button
                onClick={this.handleGoHome}
                className="flex-1 px-5 py-3.5 rounded-2xl bg-surface border border-outline-variant text-on-surface-variant hover:text-on-surface font-body text-sm font-bold active:scale-95 transition-all outline-none cursor-pointer text-center"
              >
                Return to Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
