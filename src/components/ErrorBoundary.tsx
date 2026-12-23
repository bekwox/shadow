import { Component, ErrorInfo, ReactNode } from 'react';
import { formatFriendlyError } from '../game/netGuard';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: unknown;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: unknown, info: ErrorInfo): void {
    // Log once for diagnostics without triggering any network telemetry
    console.error('[Shadow Legends] Runtime boundary caught error:', error, info.componentStack);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { title, message, isRateLimit } = formatFriendlyError(this.state.error);

    return (
      <div
        role="alert"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#070609] px-6 py-10 text-[#f3eee3]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 65% 32%, rgba(212,162,76,0.16) 0%, rgba(196,59,59,0.08) 38%, rgba(7,6,9,0.96) 76%)',
          }}
        />
        <div className="game-panel relative z-10 w-full max-w-md rounded-sm p-6 sm:p-8 text-center">
          <p className="font-display text-xs tracking-[0.28em] text-[#f2cf84] uppercase">
            Shadow Legends · Safe Mode
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#faf4e8]">
            {title}
          </h1>
          <div className="mx-auto my-4 h-[2px] w-28 bg-gradient-to-r from-transparent via-[#d4a24c] to-transparent" />
          <p className="text-sm leading-relaxed text-[#e8e1d5]/85">{message}</p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-gold-sheen w-full sm:w-auto rounded-sm border border-[#f2cf84]/70 bg-gradient-to-b from-[#d4a24c]/35 to-[#8f5e1c]/45 px-5 py-2.5 font-display text-xs font-bold tracking-[0.18em] text-[#fff6e0] uppercase hover:from-[#f2cf84]/45 hover:to-[#a87124]/55 transition-colors"
            >
              Reload Game
            </button>
            {!isRateLimit && (
              <button
                type="button"
                onClick={this.handleRetry}
                className="w-full sm:w-auto rounded-sm border border-white/20 bg-black/50 px-5 py-2.5 font-display text-xs font-semibold tracking-[0.16em] text-[#e8e1d5]/85 uppercase hover:border-[#d4a24c]/60 hover:text-[#f2cf84] transition-colors"
              >
                Try Again
              </button>
            )}
          </div>
          <p className="mt-5 text-[11px] text-[#e8e1d5]/55">
            Core gameplay runs offline in your browser · No external API key required
          </p>
        </div>
      </div>
    );
  }
}
