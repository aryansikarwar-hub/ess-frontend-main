import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Spinner for waits the user initiated and expects to be brief. For anything
 * that replaces page content, prefer a `SkeletonLoader` — it preserves layout
 * and communicates what is arriving.
 */
export function LoadingState({
  label = 'Loading',
  className,
  fullHeight = false,
}: {
  label?: string;
  className?: string;
  fullHeight?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center gap-2 text-muted-foreground',
        fullHeight ? 'min-h-[50vh]' : 'py-12',
        className,
      )}
    >
      <Loader2 className="size-5 animate-spin" aria-hidden="true" />
      <p className="text-xs">{label}…</p>
    </div>
  );
}

/** Full-viewport boot state, shown while the session is being restored. */
export function SplashLoader({ label = 'Restoring session' }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
      <div className="flex items-center gap-2">
        <div className="flex size-8 items-center justify-center rounded bg-primary text-primary-foreground">
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
            <path
              d="M3 16.5 L8 16.5 L11 8 L14.5 19 L17.5 13 L21 13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <span className="text-sm font-semibold tracking-tight">ESS Predictive Intelligence</span>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        {label}…
      </div>
    </div>
  );
}

/** Thin bar shown at the top of a panel that is refetching in the background. */
export function RefreshingBar({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden rounded-t-lg" aria-hidden="true">
      <div className="h-full w-1/3 animate-shimmer bg-primary" />
    </div>
  );
}

export { Skeleton };
