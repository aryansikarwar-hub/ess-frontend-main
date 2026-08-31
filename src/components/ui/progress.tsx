import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 0–100. Values outside the range are clamped rather than overflowing. */
  value: number;
  /** Bar colour. Callers pass a semantic intent, never a raw colour. */
  intent?: 'primary' | 'healthy' | 'warning' | 'critical' | 'ai' | 'muted';
  size?: 'xs' | 'sm' | 'default';
  label?: string;
  indeterminate?: boolean;
}

const INTENT_CLASSES: Record<NonNullable<ProgressProps['intent']>, string> = {
  primary: 'bg-primary',
  healthy: 'bg-healthy',
  warning: 'bg-warning',
  critical: 'bg-critical',
  ai: 'bg-ai',
  muted: 'bg-muted-foreground',
};

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value, intent = 'primary', size = 'default', label, indeterminate, ...props }, ref) => {
    const clamped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));

    return (
      <div
        ref={ref}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={indeterminate ? undefined : Math.round(clamped)}
        aria-label={label}
        className={cn(
          'relative w-full overflow-hidden rounded-full bg-muted',
          size === 'xs' && 'h-1',
          size === 'sm' && 'h-1.5',
          size === 'default' && 'h-2',
          className,
        )}
        {...props}
      >
        {indeterminate ? (
          <div
            className={cn(
              'absolute inset-y-0 w-1/3 animate-shimmer rounded-full',
              INTENT_CLASSES[intent],
            )}
          />
        ) : (
          <div
            className={cn('h-full rounded-full transition-[width] duration-500 ease-out', INTENT_CLASSES[intent])}
            style={{ width: `${clamped}%` }}
          />
        )}
      </div>
    );
  },
);
Progress.displayName = 'Progress';

export { Progress };
