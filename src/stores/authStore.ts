import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AuthStatus } from '@/types/auth';
import type { Permission, User, UserRole } from '@/types/user';
import { ROLE_PERMISSIONS } from '@/types/user';
import { authService } from '@/services/authService';
import { clearTokens } from '@/api/tokenStorage';

interface AuthState {
  user: User | null;
  status: AuthStatus;
  error: string | null;
  /** Timestamp of the last user interaction, used by the idle-logout timer. */
  lastActivityAt: number;

  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  logout: () => Promise<void>;
  restore: () => Promise<void>;
  touch: () => void;
  setUser: (user: User) => void;
  can: (permission: Permission) => boolean;
  canAny: (permissions: Permission[]) => boolean;
  hasRole: (...roles: UserRole[]) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      status: 'idle',
      error: null,
      lastActivityAt: Date.now(),

      async login(email, password, rememberMe) {
        set({ status: 'authenticating', error: null });
        try {
          const session = await authService.login({ email, password, rememberMe });
          set({ user: session.user, status: 'authenticated', lastActivityAt: Date.now() });
        } catch (error) {
          const message =
            typeof error === 'object' && error !== null && 'message' in error
              ? String((error as { message: unknown }).message)
              : 'Sign in failed. Please try again.';
          set({ status: 'unauthenticated', error: message, user: null });
          throw error;
        }
      },

      async logout() {
        await authService.logout();
        set({ user: null, status: 'unauthenticated', error: null });
      },

      async restore() {
        const current = get();
        if (current.status === 'authenticating') return;

        set({ status: 'authenticating' });
        try {
          const session = await authService.restore();
          if (session) {
            set({ user: session.user, status: 'authenticated' });
          } else {
            clearTokens();
            set({ user: null, status: 'unauthenticated' });
          }
        } catch {
          clearTokens();
          set({ user: null, status: 'unauthenticated' });
        }
      },

      touch() {
        set({ lastActivityAt: Date.now() });
      },

      setUser(user) {
        set({ user });
      },

      /**
       * Permission checks are capability-based, never `role === 'admin'`.
       * Adding a role is then a change to ROLE_PERMISSIONS alone.
       */
      can(permission) {
        const { user } = get();
        if (!user) return false;
        return ROLE_PERMISSIONS[user.role].includes(permission);
      },

      canAny(permissions) {
        return permissions.some((permission) => get().can(permission));
      },

      hasRole(...roles) {
        const { user } = get();
        return user ? roles.includes(user.role) : false;
      },
    }),
    {
      name: 'ess.auth',
      storage: createJSONStorage(() => localStorage),
      // Only the identity is persisted. Status is recomputed on boot from the
      // token, so a stale "authenticated" flag can never grant access.
      partialize: (state) => ({ user: state.user }),
    },
  ),
);
