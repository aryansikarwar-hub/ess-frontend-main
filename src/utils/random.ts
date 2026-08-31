/**
 * Deterministic pseudo-random helpers.
 *
 * The mock dataset must be identical on every reload — otherwise a chart's
 * shape changes under the developer mid-review and screenshots never match.
 * `mulberry32` is a small, fast, well-distributed 32-bit generator; seeding it
 * per dataset keeps each fixture independent of the order the others load in.
 */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Rng {
  next(): number;
  int(min: number, max: number): number;
  float(min: number, max: number, precision?: number): number;
  pick<T>(items: readonly T[]): T;
  pickMany<T>(items: readonly T[], count: number): T[];
  bool(probability?: number): boolean;
  /** Box–Muller normal deviate; measurements are far more realistic with it. */
  normal(mean: number, stdDev: number): number;
}

export function rng(seed: number): Rng {
  const next = createRng(seed);

  const api: Rng = {
    next,
    int: (min, max) => Math.floor(next() * (max - min + 1)) + min,
    float: (min, max, precision = 2) => {
      const value = next() * (max - min) + min;
      const factor = 10 ** precision;
      return Math.round(value * factor) / factor;
    },
    pick: (items) => items[Math.floor(next() * items.length)] as (typeof items)[number],
    pickMany: (items, count) => {
      const pool = [...items];
      const out: (typeof items)[number][] = [];
      const take = Math.min(count, pool.length);
      for (let i = 0; i < take; i += 1) {
        const index = Math.floor(next() * pool.length);
        out.push(pool.splice(index, 1)[0] as (typeof items)[number]);
      }
      return out;
    },
    bool: (probability = 0.5) => next() < probability,
    normal: (mean, stdDev) => {
      const u = Math.max(next(), Number.EPSILON);
      const v = next();
      const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      return mean + z * stdDev;
    },
  };

  return api;
}

/** Clamp a value into an inclusive range. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, precision: number): number {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}
