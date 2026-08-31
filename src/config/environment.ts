/**
 * Single, typed read of `import.meta.env`.
 *
 * Nothing else in the codebase touches `import.meta.env` directly — that keeps
 * every configurable value discoverable in one place and stops a stray
 * `VITE_SECRET_KEY` from creeping into the bundle unnoticed.
 */

function readString(value: string | undefined, fallback: string): string {
  return value && value.length > 0 ? value : fallback;
}

function readBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return value === 'true' || value === '1';
}

function readNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const env = {
  apiBaseUrl: readString(import.meta.env.VITE_API_BASE_URL, '/api/v1'),
  wsUrl: readString(import.meta.env.VITE_WS_URL, ''),

  /**
   * When true, every service resolves from `src/data` instead of the network.
   * Flipping this to false is the entire "connect to the backend" migration —
   * no component, hook or page changes.
   */
  useMocks: readBoolean(import.meta.env.VITE_USE_MOCKS, true),
  mockLatencyMs: readNumber(import.meta.env.VITE_MOCK_LATENCY, 380),

  routerMode: import.meta.env.VITE_ROUTER_MODE === 'hash' ? ('hash' as const) : ('browser' as const),

  appEnv: readString(import.meta.env.VITE_APP_ENV, 'development'),
  appVersion: readString(import.meta.env.VITE_APP_VERSION, '1.0.0'),
  sessionIdleMinutes: readNumber(import.meta.env.VITE_SESSION_IDLE_MINUTES, 30),

  isProduction: import.meta.env.PROD,
  isDevelopment: import.meta.env.DEV,
} as const;

export type Environment = typeof env;
