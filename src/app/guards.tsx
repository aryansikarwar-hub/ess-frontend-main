import * as React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import type { Permission } from '@/types/user';
import { SplashLoader } from '@/components/common/LoadingState';

/**
 * Route guards.
 *
 * These are a usability layer, not a security boundary: they stop a user
 * landing on a page they cannot use. Authorisation is enforced by the API on
 * every request, and this code assumes nothing it does can be trusted by the
 * server.
 */

/** Restores the session once on boot, before any protected route renders. */
export function SessionBootstrap({ children }: { children: React.ReactNode }) {
  const status = useAuthStore((state) => state.status);
  const restore = useAuthStore((state) => state.restore);
  const [attempted, setAttempted] = React.useState(false);

  React.useEffect(() => {
    if (!attempted && status === 'idle') {
      setAttempted(true);
      void restore();
    }
  }, [attempted, status, restore]);

  if (status === 'idle' || (status === 'authenticating' && !attempted)) {
    return <SplashLoader />;
  }

  return <>{children}</>;
}

export function RequireAuth() {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (status === 'authenticating') return <SplashLoader />;

  if (status !== 'authenticated' || !user) {
    // `from` lets the login screen return the user where they were headed.
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
}

/** Sends an already-authenticated user away from the login/signup screens. */
export function RequireAnonymous() {
  const status = useAuthStore((state) => state.status);
  if (status === 'authenticated') return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

export function RequirePermission({ permission }: { permission: Permission }) {
  const can = useAuthStore((state) => state.can);
  if (!can(permission)) return <Navigate to="/forbidden" replace />;
  return <Outlet />;
}
