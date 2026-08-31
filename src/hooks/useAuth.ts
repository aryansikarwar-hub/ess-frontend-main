import { useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { registerInterceptorHooks } from '@/api/interceptors';
import { env } from '@/config/environment';
import type { Permission, UserRole } from '@/types/user';

/**
 * The single entry point components use for identity and permissions.
 *
 * Selecting individual slices (rather than the whole store) keeps a component
 * that only checks a permission from re-rendering when, say, `lastActivityAt`
 * changes on every mouse move.
 */
export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const error = useAuthStore((state) => state.error);
  const login = useAuthStore((state) => state.login);
  const logout = useAuthStore((state) => state.logout);
  const restore = useAuthStore((state) => state.restore);
  const can = useAuthStore((state) => state.can);
  const canAny = useAuthStore((state) => state.canAny);
  const hasRole = useAuthStore((state) => state.hasRole);

  return {
    user,
    status,
    error,
    isAuthenticated: status === 'authenticated' && user !== null,
    isLoading: status === 'authenticating',
    login,
    logout,
    restore,
    can,
    canAny,
    hasRole,
  };
}

/** Convenience guard for conditional rendering: `usePermission('lot:write')`. */
export function usePermission(permission: Permission): boolean {
  return useAuthStore((state) => state.can(permission));
}

export function useRole(...roles: UserRole[]): boolean {
  return useAuthStore((state) => state.hasRole(...roles));
}

/**
 * Automatic logout after a period of inactivity, and a redirect to the login
 * screen when the transport reports the session is gone.
 *
 * Mounted once, by AppLayout.
 */
export function useSessionGuard(): void {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const touch = useAuthStore((state) => state.touch);

  const endSession = useCallback(
    async (reason: 'idle' | 'unauthenticated') => {
      await logout();
      navigate(`/login?reason=${reason}`, { replace: true });
    },
    [logout, navigate],
  );

  useEffect(() => {
    registerInterceptorHooks({ onUnauthenticated: () => void endSession('unauthenticated') });
  }, [endSession]);

  useEffect(() => {
    const idleMs = env.sessionIdleMinutes * 60_000;
    let timer = window.setTimeout(() => void endSession('idle'), idleMs);

    const reset = () => {
      touch();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void endSession('idle'), idleMs);
    };

    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'scroll', 'focus'];
    events.forEach((event) => window.addEventListener(event, reset, { passive: true }));

    return () => {
      window.clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, reset));
    };
  }, [endSession, touch]);
}
