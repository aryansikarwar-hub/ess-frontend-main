import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/toaster';
import { ErrorBoundary } from '@/components/common/ErrorState';
import { useUiStore, applyTheme } from '@/stores/uiStore';

/**
 * Query defaults.
 *
 * Tuned for an operations console someone leaves open all day:
 *  - a 30s stale window, so returning to a tab does not stampede the gateway;
 *  - refetch on window focus, so a screen left open overnight is not trusted;
 *  - no retry on 4xx, because a 403 will still be a 403 on the third attempt.
 */
function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        retry: (failureCount, error) => {
          const status = (error as { status?: number } | null)?.status;
          if (status !== undefined && status >= 400 && status < 500) return false;
          return failureCount < 2;
        },
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      },
      mutations: {
        retry: false,
      },
    },
  });
}

/** Keeps the DOM theme class in sync, including live OS preference changes. */
function ThemeSynchroniser({ children }: { children: React.ReactNode }) {
  const mode = useUiStore((state) => state.theme.mode);

  React.useEffect(() => {
    applyTheme(mode);
  }, [mode]);

  React.useEffect(() => {
    if (mode !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [mode]);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  // Created once per mount so React Strict Mode's double-invoke in development
  // does not discard a populated cache.
  const [queryClient] = React.useState(createQueryClient);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeSynchroniser>
          <TooltipProvider delayDuration={250} skipDelayDuration={400}>
            {children}
            <Toaster />
          </TooltipProvider>
        </ThemeSynchroniser>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
