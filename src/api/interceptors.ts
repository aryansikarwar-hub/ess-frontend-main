import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import axios from 'axios';
import type { ApiError } from '@/types/common';
import type { AuthTokens } from '@/types/auth';
import { env } from '@/config/environment';
import { endpoints } from './endpoints';
import { clearTokens, readTokens, writeTokens } from './tokenStorage';

/** Callbacks the app registers so the transport can signal session loss. */
interface InterceptorHooks {
  onUnauthenticated: () => void;
}

let hooks: InterceptorHooks = { onUnauthenticated: () => undefined };

export function registerInterceptorHooks(next: Partial<InterceptorHooks>): void {
  hooks = { ...hooks, ...next };
}

interface RetryableConfig extends InternalAxiosRequestConfig {
  /** Guards against an infinite refresh → 401 → refresh loop. */
  _retried?: boolean;
}

/**
 * A single in-flight refresh, shared by every request that 401s while it runs.
 * Without this, ten parallel queries produce ten refresh calls and nine of them
 * invalidate the token the tenth just stored.
 */
let refreshPromise: Promise<AuthTokens | null> | null = null;

async function refreshAccessToken(): Promise<AuthTokens | null> {
  const current = readTokens();
  if (!current?.refreshToken) return null;

  try {
    // A bare client: the instance's own interceptors must not run here.
    const response = await axios.post<AuthTokens>(
      `${env.apiBaseUrl}${endpoints.auth.refresh}`,
      { refreshToken: current.refreshToken },
      { headers: { 'Content-Type': 'application/json' } },
    );
    writeTokens(response.data);
    return response.data;
  } catch {
    clearTokens();
    return null;
  }
}

export function normaliseError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ code?: string; message?: string; details?: Record<string, unknown> }>;
    const status = axiosError.response?.status ?? 0;
    const payload = axiosError.response?.data;

    if (status === 0) {
      return {
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'Could not reach the platform API. Check your connection and try again.',
      };
    }

    return {
      status,
      code: payload?.code ?? `HTTP_${status}`,
      message: payload?.message ?? defaultMessageFor(status),
      details: payload?.details,
      traceId: (axiosError.response?.headers?.['x-trace-id'] as string | undefined) ?? undefined,
    };
  }

  if (error instanceof Error) {
    return { status: 0, code: 'CLIENT_ERROR', message: error.message };
  }

  return { status: 0, code: 'UNKNOWN', message: 'An unexpected error occurred.' };
}

function defaultMessageFor(status: number): string {
  switch (status) {
    case 400:
      return 'The request was rejected as invalid.';
    case 401:
      return 'Your session has expired. Please sign in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource could not be found.';
    case 409:
      return 'This change conflicts with the current state of the resource.';
    case 422:
      return 'The submitted data failed validation.';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    case 503:
      return 'The service is temporarily unavailable.';
    default:
      return status >= 500
        ? 'The platform encountered an internal error. Engineering has been notified.'
        : 'The request could not be completed.';
  }
}

export function attachInterceptors(client: AxiosInstance): void {
  client.interceptors.request.use((config) => {
    const tokens = readTokens();
    if (tokens?.accessToken) {
      config.headers.set('Authorization', `${tokens.tokenType} ${tokens.accessToken}`);
    }
    // Correlates a browser action with the gateway's logs during support calls.
    config.headers.set('X-Client-Request-Id', crypto.randomUUID());
    config.headers.set('X-Client-Version', env.appVersion);
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const config = error.config as RetryableConfig | undefined;
      const status = error.response?.status;

      const isRefreshCall = config?.url?.includes(endpoints.auth.refresh);

      if (status === 401 && config && !config._retried && !isRefreshCall) {
        config._retried = true;

        refreshPromise ??= refreshAccessToken().finally(() => {
          refreshPromise = null;
        });

        const tokens = await refreshPromise;

        if (tokens) {
          config.headers.set('Authorization', `${tokens.tokenType} ${tokens.accessToken}`);
          return client.request(config);
        }

        hooks.onUnauthenticated();
      }

      return Promise.reject(normaliseError(error));
    },
  );
}
