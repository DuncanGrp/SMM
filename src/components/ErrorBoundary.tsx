import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Nexus SMM ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080c16] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#101727] border border-cyan-500/30 p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-lg font-semibold text-white">Something went wrong</h1>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              The panel hit a sync or rendering error. You can reload safely without losing your
              account.
            </p>
            <pre className="text-xs font-mono text-slate-400 bg-[#090e1a] border border-slate-800 rounded-lg p-3 overflow-x-auto max-h-32">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-400 to-purple-500 hover:brightness-110 transition"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Panel
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
