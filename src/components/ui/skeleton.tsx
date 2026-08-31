import type * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Loading placeholder.
 *
 * A skeleton should occupy the same box the real content will, otherwise the
 * page jumps when data arrives — the single most common cause of a mis-click
 * on a dashboard that auto-refreshes.
 */
function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn('relative overflow-hidden rounded bg-muted', className)}
      {...props}
    >
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-foreground/[0.045] to-transparent" />
    </div>
  );
}

export { Skeleton };
