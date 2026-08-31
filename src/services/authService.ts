import { get, post } from '@/api/apiClient';
import { endpoints } from '@/api/endpoints';
import { clearTokens, readTokens, writeTokens } from '@/api/tokenStorage';
import { mockError, resolve } from '@/api/mockTransport';
import type { AuthSession, AuthTokens, ForgotPasswordPayload, LoginCredentials, SignupPayload } from '@/types/auth';
import type { User } from '@/types/user';
import { mockCurrentUser, mockUsers } from '@/data/mockUsers';
import { env } from '@/config/environment';
import { iso } from '@/utils/dateUtils';

/**
 * No real authentication happens in the frontend. The mock branch issues an
 * opaque, obviously-fake token so nothing downstream can mistake it for a
 * credential; the live branch is the code that will actually run in production.
 */
function issueMockTokens(): AuthTokens {
  return {
    accessToken: `mock.access.${crypto.randomUUID()}`,
    refreshToken: `mock.refresh.${crypto.randomUUID()}`,
    expiresAt: iso(new Date(Date.now() + 15 * 60_000)),
    tokenType: 'Bearer',
  };
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    return resolve(
      () => {
        const email = credentials.email.trim().toLowerCase();
        // Any password is accepted in the demo; the email must match a known
        // account so role-based UI can be previewed by signing in as anyone.
        const user = mockUsers.find((entry) => entry.email.toLowerCase() === email) ?? mockCurrentUser;

        if (user.status === 'suspended' || user.status === 'deactivated') {
          return mockError(403, 'ACCOUNT_DISABLED', 'This account has been suspended. Contact your administrator.');
        }

        const session: AuthSession = { user, tokens: issueMockTokens() };
        writeTokens(session.tokens);
        return session;
      },
      async () => {
        const session = await post<AuthSession, LoginCredentials>(endpoints.auth.login, credentials);
        writeTokens(session.tokens);
        return session;
      },
    );
  },

  async signup(payload: SignupPayload): Promise<{ status: 'pending-approval'; email: string }> {
    return resolve(
      () => ({ status: 'pending-approval' as const, email: payload.email }),
      () => post<{ status: 'pending-approval'; email: string }, SignupPayload>(endpoints.auth.signup, payload),
    );
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<{ sent: true }> {
    return resolve(
      () => ({ sent: true as const }),
      () => post<{ sent: true }, ForgotPasswordPayload>(endpoints.auth.forgotPassword, payload),
    );
  },

  async me(): Promise<User> {
    return resolve(
      () => mockCurrentUser,
      () => get<User>(endpoints.auth.me),
    );
  },

  /** Restores a session from storage on a cold load. */
  async restore(): Promise<AuthSession | null> {
    const tokens = readTokens();
    if (!tokens) return null;

    return resolve(
      () => ({ user: mockCurrentUser, tokens }),
      async () => ({ user: await get<User>(endpoints.auth.me), tokens }),
    );
  },

  async logout(): Promise<void> {
    try {
      // Revoke the refresh token server-side. Skipped against the mock backend,
      // where there is nothing to revoke.
      if (!env.useMocks) await post<void>(endpoints.auth.logout);
    } catch {
      // A failed logout must never trap the user in the application.
    } finally {
      clearTokens();
    }
  },
};
