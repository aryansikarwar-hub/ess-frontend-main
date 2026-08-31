import type { AuthTokens } from '@/types/auth';

/**
 * Token persistence, isolated from both the auth store and the Axios
 * interceptors so neither has to import the other — a circular import here is
 * the classic cause of "cannot access before initialisation" at boot.
 *
 * Storage note: tokens live in `localStorage` because this SPA is served from a
 * different origin to the API. When the backend can issue httpOnly, SameSite
 * cookies on a shared origin, that is strictly better and this module is the
 * only thing that needs to change.
 */
const ACCESS_KEY = 'ess.auth.tokens';

let cached: AuthTokens | null = null;

export function readTokens(): AuthTokens | null {
  if (cached) return cached;
  try {
    const raw = window.localStorage.getItem(ACCESS_KEY);
    if (!raw) return null;
    cached = JSON.parse(raw) as AuthTokens;
    return cached;
  } catch {
    return null;
  }
}

export function writeTokens(tokens: AuthTokens | null): void {
  cached = tokens;
  try {
    if (tokens) {
      window.localStorage.setItem(ACCESS_KEY, JSON.stringify(tokens));
    } else {
      window.localStorage.removeItem(ACCESS_KEY);
    }
  } catch {
    /* Private browsing or a storage quota error — the session still works,
       it simply will not survive a reload. */
  }
}

export function clearTokens(): void {
  writeTokens(null);
}

/** True when the access token is gone or within 60s of expiring. */
export function isAccessTokenExpiring(tokens: AuthTokens | null = readTokens()): boolean {
  if (!tokens) return true;
  const expiry = new Date(tokens.expiresAt).getTime();
  return Number.isNaN(expiry) || expiry - Date.now() < 60_000;
}
