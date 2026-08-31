import { env } from '@/config/environment';
import type { ApiError } from '@/types/common';

/**
 * The switch between mock data and the live API.
 *
 * Every service method is written as:
 *
 *   export const getLots = (params?: QueryParams) =>
 *     resolve(() => queryCollection(mockLots, params, [...]), () => get(endpoints.lots.list, { params }));
 *
 * When `VITE_USE_MOCKS` is false the second argument runs and the first is
 * never evaluated. That is the whole backend migration: a single environment
 * variable, with no change to services, hooks, components or pages.
 */
export async function resolve<T>(mock: () => T | Promise<T>, live: () => Promise<T>): Promise<T> {
  if (!env.useMocks) return live();
  await delay();
  return mock();
}

/** Artificial latency, so skeletons and spinners are exercised in development. */
export function delay(ms: number = env.mockLatencyMs): Promise<void> {
  // A little jitter stops every card on a page resolving on the same frame,
  // which is what makes a mocked dashboard look implausibly instant.
  const jittered = ms + Math.random() * ms * 0.4;
  return new Promise((done) => window.setTimeout(done, jittered));
}

/** Reject with the same shape the Axios interceptor produces. */
export function mockError(status: number, code: string, message: string): Promise<never> {
  const error: ApiError = { status, code, message };
  return Promise.reject(error);
}

export function notFound(resource: string, id: string): Promise<never> {
  return mockError(404, 'NOT_FOUND', `${resource} “${id}” could not be found.`);
}
