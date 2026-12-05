import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  details: string | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      details: null,
    };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const rawMsg = error instanceof Error ? error.message : String(error);
    try {
      const parsed = JSON.parse(rawMsg) as {
        error?: string;
        operationType?: string;
        path?: string | null;
      };
      if (parsed && typeof parsed === 'object' && parsed.operationType) {
        return {
          hasError: true,
          message: `Erreur Firestore (${parsed.operationType}) sur ${parsed.path || 'la base'}`,
          details: parsed.error || rawMsg,
        };
      }
    } catch {
      // Message texte standard
    }
    return {
      hasError: true,
      message: 'Une erreur technique est survenue dans le portail BAGO.',
      details: rawMsg,
    };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('BAGO ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white rounded-2xl border border-red-200 p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-base font-extrabold text-[#0B2240]">
                {this.state.message}
              </h1>
            </div>
            {this.state.details && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700 break-words">
                {this.state.details}
              </div>
            )}
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '', details: null })}
              className="px-4 py-2.5 rounded-lg bg-[#0B2240] hover:bg-[#133158] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#FF8C00]" />
              <span>Recharger l’interface</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
