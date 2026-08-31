import * as React from 'react';
import { AlertTriangle, RotateCcw, ServerCrash, ShieldOff, WifiOff } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { ApiError } from '@/types/common';

function isApiError(error: unknown): error is ApiError {
  return typeof error === 'object' && error !== null && 'status' in error && 'message' in error;
}

interface Presentation {
  icon: LucideIcon;
  title: string;
  description: string;
  retryable: boolean;
}

/**
 * Map a failure onto something the user can act on.
 *
 * A stack trace helps nobody in a test lab. A 403 needs an administrator, a 0
 * needs the network checked, a 500 needs the trace id quoted to support — and
 * only some of those are worth a Retry button.
 */
function present(error: unknown): Presentation {
  if (!isApiError(error)) {
    return {
      icon: AlertTriangle,
      title: 'Something went wrong',
      description: 'The page could not finish loading. Retrying usually resolves it.',
      retryable: true,
    };
  }

  if (error.status === 0) {
    return {
      icon: WifiOff,
      title: 'Cannot reach the platform',
      description: 'The API did not respond. Check your network connection, then retry.',
      retryable: true,
    };
  }

  if (error.status === 403) {
    return {
      icon: ShieldOff,
      title: 'You do not have access to this',
      description: 'Your role does not include permission for this resource. Contact an administrator if you need it.',
      retryable: false,
    };
  }

  if (error.status === 404) {
    return {
      icon: AlertTriangle,
      title: 'Not found',
      description: error.message,
      retryable: false,
    };
  }

  if (error.status >= 500) {
    return {
      icon: ServerCrash,
      title: 'The platform returned an error',
      description: error.message,
      retryable: true,
    };
  }

  return { icon: AlertTriangle, title: 'Request failed', description: error.message, retryable: true };
}

export interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  size?: 'sm' | 'default';
  className?: string;
}

export function ErrorState({ error, onRetry, size = 'default', className }: ErrorStateProps) {
  const { icon: Icon, title, description, retryable } = present(error);
  const traceId = isApiError(error) ? error.traceId : undefined;

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center text-center',
        size === 'sm' ? 'gap-2 px-4 py-8' : 'gap-3 px-6 py-14',
        className,
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center rounded-full border border-critical/25 bg-critical-soft text-critical',
          size === 'sm' ? 'size-9' : 'size-12',
        )}
        aria-hidden="true"
      >
        <Icon className={size === 'sm' ? 'size-4' : 'size-5'} />
      </div>

      <div className="max-w-md space-y-1">
        <p className={cn('font-semibold', size === 'sm' ? 'text-sm' : 'text-base')}>{title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
        {traceId ? (
          <p className="pt-1 font-mono text-2xs text-muted-foreground">
            Trace ID <span className="select-all font-semibold">{traceId}</span>
          </p>
        ) : null}
      </div>

      {retryable && onRetry ? (
        <Button size="sm" variant="outline" onClick={onRetry} className="mt-1">
          <RotateCcw aria-hidden="true" />
          Retry
        </Button>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Error boundary                                                             */
/* -------------------------------------------------------------------------- */

interface BoundaryProps {
  children: React.ReactNode;
  fallback?: (error: Error, reset: () => void) => React.ReactNode;
}

interface BoundaryState {
  error: Error | null;
}

/**
 * Catches render-time exceptions so one broken chart cannot take down the whole
 * application shell. Wraps the routed outlet, and each dashboard panel.
 */
export class ErrorBoundary extends React.Component<BoundaryProps, BoundaryState> {
  override state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Replace with the platform's telemetry sink when one is configured.
    console.error('[ESS] Unhandled render error', error, info.componentStack);
  }

  private reset = () => this.setState({ error: null });

  override render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    if (this.props.fallback) return this.props.fallback(error, this.reset);

    return <ErrorState error={error} onRetry={this.reset} />;
  }
}
