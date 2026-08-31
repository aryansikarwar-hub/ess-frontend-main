import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/stores/uiStore';
import { useSessionGuard } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { useRealtime } from '@/hooks/useRealtime';
import { ErrorBoundary } from '@/components/common/ErrorState';
import { PageSkeleton } from '@/components/common/SkeletonLoader';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { MobileNavigation } from './MobileNavigation';
import { CommandPalette } from './CommandPalette';

/**
 * Application shell.
 *
 * Desktop is a fixed sidebar plus a scrolling content column; below `lg` the
 * sidebar becomes a drawer and the content takes the full width. Content is the
 * only scroll container, so the header and navigation stay put — which matters
 * when an operator is comparing a table against a chamber readout.
 *
 * Cross-cutting concerns are mounted here exactly once: idle-session handling,
 * the notification poll, the realtime channel, the command palette and the
 * error boundary that stops one failing panel from blanking the application.
 */
export function AppLayout() {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);

  useSessionGuard();
  useNotifications();
  useRealtime();

  return (
    <div className="min-h-screen bg-background">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Sidebar />
      <MobileNavigation />
      <CommandPalette />

      <div
        className={cn(
          'flex min-h-screen flex-col transition-[padding] duration-200 ease-out',
          collapsed ? 'lg:pl-sidebar-collapsed' : 'lg:pl-sidebar',
        )}
      >
        <Navbar />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-3 py-4 focus:outline-none sm:px-4 lg:px-6 lg:py-5"
        >
          <div className="mx-auto w-full max-w-[112rem]">
            <ErrorBoundary>
              <Suspense fallback={<PageSkeleton />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>

        <footer className="border-t border-border px-4 py-3 lg:px-6">
          <p className="text-2xs text-muted-foreground">
            ESS Predictive Intelligence · Nexgen Aerospace, Environmental Test Division · Model outputs are
            decision support and require engineering review before action.
          </p>
        </footer>
      </div>
    </div>
  );
}
