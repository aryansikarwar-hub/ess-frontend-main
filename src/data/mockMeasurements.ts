import type {
  Measurement,
  MeasurementSeries,
  MeasurementSeriesPoint,
  MeasurementType,
} from '@/types/measurement';
import { MEASUREMENT_CATALOG, MEASUREMENT_TYPES } from '@/types/measurement';
import { hoursAgo, iso } from '@/utils/dateUtils';
import { average, percentile, standardDeviation } from '@/utils/collections';
import { clamp, rng, roundTo } from '@/utils/random';
import { findComponent } from './mockComponents';

/**
 * Measurement series are generated on demand rather than stored: 950
 * components × 8 channels × 96 points would be ~700k objects held in memory for
 * no benefit, since only the component currently on screen is ever charted.
 *
 * The seed is derived from the component id and channel, so the same series is
 * reproduced byte-for-byte on every call — charts do not jitter between
 * navigations and a screenshot taken today matches one taken tomorrow.
 */
function seedFrom(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

interface SeriesOptions {
  points?: number;
  hoursSpan?: number;
  /** 0 = flat, 1 = drifts across the full spec window over the series. */
  driftFactor?: number;
  noiseFactor?: number;
}

export function generateMeasurementSeries(
  componentId: string,
  type: MeasurementType,
  options: SeriesOptions = {},
): MeasurementSeries {
  const { points = 96, hoursSpan = 168 } = options;
  const descriptor = MEASUREMENT_CATALOG[type];
  const component = findComponent(componentId);
  const random = rng(seedFrom(`${componentId}:${type}`));

  const span = descriptor.nominalMax - descriptor.nominalMin;
  const centre = descriptor.nominalMin + span / 2;

  // Degraded channels drift; healthy ones wander around the nominal centre.
  const isDegraded = component?.degradedChannels.includes(type) ?? false;
  const health = component?.healthScore ?? 90;
  const drift = options.driftFactor ?? (isDegraded ? 0.34 + (100 - health) / 260 : 0.04);
  const noise = options.noiseFactor ?? (isDegraded ? 0.055 : 0.03);

  const direction = type === 'voltage' || type === 'pressure' ? -1 : 1;
  const series: MeasurementSeriesPoint[] = [];

  for (let i = 0; i < points; i += 1) {
    const progress = i / (points - 1);
    const hoursBack = hoursSpan - progress * hoursSpan;

    // Slow drift + a diurnal-scale oscillation + gaussian measurement noise.
    const driftTerm = direction * drift * span * progress ** 1.6;
    const cyclic = Math.sin(progress * Math.PI * 3.2) * span * 0.035;
    const jitter = random.normal(0, span * noise);

    const raw = centre + driftTerm + cyclic + jitter;
    const value = roundTo(
      clamp(raw, descriptor.nominalMin - span * 0.22, descriptor.nominalMax + span * 0.22),
      descriptor.precision,
    );

    series.push({
      timestamp: iso(hoursAgo(hoursBack)),
      cycle: Math.round(progress * 120),
      value,
      upperSpec: descriptor.nominalMax,
      lowerSpec: descriptor.nominalMin,
      baseline: roundTo(centre, descriptor.precision),
    });
  }

  const values = series.map((point) => point.value);
  const mean = average(values);
  const stdDev = standardDeviation(values);
  const outOfSpecCount = values.filter(
    (value) => value < descriptor.nominalMin || value > descriptor.nominalMax,
  ).length;

  // Cpk against the tighter of the two spec limits — the conservative form
  // reliability engineering reports.
  const cpk =
    stdDev > 0
      ? roundTo(
          Math.min(
            (descriptor.nominalMax - mean) / (3 * stdDev),
            (mean - descriptor.nominalMin) / (3 * stdDev),
          ),
          2,
        )
      : 0;

  return {
    componentId,
    type,
    unit: descriptor.unit,
    points: series,
    stats: {
      min: roundTo(Math.min(...values), descriptor.precision),
      max: roundTo(Math.max(...values), descriptor.precision),
      mean: roundTo(mean, descriptor.precision),
      stdDev: roundTo(stdDev, descriptor.precision + 1),
      cpk,
      outOfSpecCount,
    },
  };
}

export function generateAllSeries(componentId: string): MeasurementSeries[] {
  return MEASUREMENT_TYPES.filter((type) => type !== 'cycleCount').map((type) =>
    generateMeasurementSeries(componentId, type),
  );
}

/** Flat measurement records — what the Measurements tab tabulates. */
export function generateMeasurementRecords(componentId: string, limit = 60): Measurement[] {
  const component = findComponent(componentId);
  const random = rng(seedFrom(`${componentId}:records`));
  const records: Measurement[] = [];

  MEASUREMENT_TYPES.filter((type) => type !== 'cycleCount').forEach((type) => {
    const series = generateMeasurementSeries(componentId, type, { points: 24, hoursSpan: 96 });
    const descriptor = MEASUREMENT_CATALOG[type];

    series.points.forEach((point, index) => {
      const inSpec = point.value >= descriptor.nominalMin && point.value <= descriptor.nominalMax;
      records.push({
        id: `${componentId}-${type}-${index}`,
        componentId,
        lotId: component?.lotId ?? 'lot-001',
        type,
        value: point.value,
        unit: descriptor.unit,
        recordedAt: point.timestamp,
        cycle: point.cycle,
        chamberId: `CH-0${random.int(1, 4)}`,
        inSpec,
        deviationSigma: roundTo(
          series.stats.stdDev > 0 ? (point.value - series.stats.mean) / series.stats.stdDev : 0,
          2,
        ),
      });
    });
  });

  return records
    .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())
    .slice(0, limit);
}

/** Distribution of a channel across a lot — feeds the analytics histogram. */
export function generateChannelDistribution(
  componentIds: string[],
  type: MeasurementType,
): number[] {
  return componentIds.flatMap((componentId) =>
    generateMeasurementSeries(componentId, type, { points: 18, hoursSpan: 72 }).points.map(
      (point) => point.value,
    ),
  );
}

export function summariseDistribution(values: number[]): {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  outliers: number[];
} {
  if (values.length === 0) {
    return { min: 0, q1: 0, median: 0, q3: 0, max: 0, outliers: [] };
  }
  const q1 = percentile(values, 0.25);
  const median = percentile(values, 0.5);
  const q3 = percentile(values, 0.75);
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const inliers = values.filter((value) => value >= lowerFence && value <= upperFence);
  const outliers = values.filter((value) => value < lowerFence || value > upperFence);

  return {
    min: roundTo(Math.min(...(inliers.length ? inliers : values)), 2),
    q1: roundTo(q1, 2),
    median: roundTo(median, 2),
    q3: roundTo(q3, 2),
    max: roundTo(Math.max(...(inliers.length ? inliers : values)), 2),
    outliers: outliers.slice(0, 8).map((value) => roundTo(value, 2)),
  };
}
