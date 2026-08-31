import type {
  AnalyticsBundle,
  BoxPlotSeries,
  ComponentPerformanceRow,
  CorrelationCell,
  FailurePattern,
  HistogramBin,
  LotComparisonRow,
  ParametricPoint,
  TrendSeriesPoint,
} from '@/types/analytics';
import { COMPONENT_TYPES } from '@/types/component';
import type { MeasurementType } from '@/types/measurement';
import { MEASUREMENT_CATALOG } from '@/types/measurement';
import { average } from '@/utils/collections';
import { daysAgo, iso } from '@/utils/dateUtils';
import { clamp, rng, roundTo } from '@/utils/random';
import { mockComponents } from './mockComponents';
import { mockLots } from './mockLots';
import { generateChannelDistribution, generateMeasurementSeries, summariseDistribution } from './mockMeasurements';

const random = rng(661199);

export function buildTrendSeries(days = 60): TrendSeriesPoint[] {
  return Array.from({ length: days }, (_, index) => {
    const progress = index / (days - 1);
    return {
      date: iso(daysAgo(days - 1 - index)),
      // Health erodes as the fleet ages through the screening programme.
      averageHealth: roundTo(clamp(88 - progress * 11 + random.normal(0, 1.3), 40, 100), 1),
      averageRisk: roundTo(clamp(34 + progress * 19 + random.normal(0, 2.1), 0, 100), 1),
      anomalies: Math.max(0, Math.round(6 + progress * 14 + random.normal(0, 3))),
      predictionAccuracy: roundTo(clamp(0.881 + progress * 0.042 + random.normal(0, 0.008), 0.7, 0.99), 3),
    } satisfies TrendSeriesPoint;
  });
}

export function buildComponentPerformance(): ComponentPerformanceRow[] {
  return COMPONENT_TYPES.map((type) => {
    const rows = mockComponents.filter((component) => component.type === type);
    const failing = rows.filter((component) => component.riskLevel === 'critical').length;

    return {
      componentType: type,
      count: rows.length,
      averageHealth: roundTo(average(rows.map((component) => component.healthScore)), 1),
      averageRisk: roundTo(average(rows.map((component) => component.riskScore)), 1),
      anomalyRate: roundTo(average(rows.map((component) => component.anomalyScore)), 3),
      failureRate: rows.length ? roundTo(failing / rows.length, 3) : 0,
      meanOperatingHours: Math.round(average(rows.map((component) => component.operatingHours))),
    } satisfies ComponentPerformanceRow;
  }).sort((a, b) => b.averageRisk - a.averageRisk);
}

export function buildLotComparison(): LotComparisonRow[] {
  return mockLots.map((lot) => ({
    lotId: lot.id,
    lotNumber: lot.lotNumber,
    product: lot.product,
    healthScore: lot.healthScore,
    riskScore: lot.riskScore,
    yieldPercent: lot.yieldPercent,
    anomalyCount: lot.anomalyCount,
    componentCount: lot.componentCount,
    predictionConfidence: lot.predictionConfidence,
  }));
}

export function buildFailurePatterns(): FailurePattern[] {
  const withMode = mockComponents.filter((component) => component.potentialFailureMode !== null);
  const modes = Array.from(new Set(withMode.map((component) => component.potentialFailureMode as string)));
  const total = withMode.length || 1;

  const channelForMode: Record<string, MeasurementType> = {
    'Thermal interface degradation': 'temperature',
    'Solder joint fatigue': 'stress',
    'Dielectric breakdown': 'voltage',
    'Seal leakage': 'pressure',
    'Bond wire lift-off': 'vibration',
    'Capacitor ESR drift': 'voltage',
    'Mechanical resonance fracture': 'vibration',
    'Corrosion / moisture ingress': 'humidity',
  };

  return modes
    .map((mode) => {
      const rows = withMode.filter((component) => component.potentialFailureMode === mode);
      return {
        mode,
        occurrences: rows.length,
        share: roundTo(rows.length / total, 3),
        averageTimeToFailureHours: Math.round(average(rows.map((component) => 400 - component.riskScore * 3))),
        primaryChannel: channelForMode[mode] ?? 'temperature',
        affectedLots: Array.from(new Set(rows.map((component) => component.lotNumber))).slice(0, 5),
      } satisfies FailurePattern;
    })
    .sort((a, b) => b.occurrences - a.occurrences);
}

/**
 * Parametric scatter — each point is one component plotted on two channels,
 * coloured by risk. This is the view that makes batch-level clustering visible.
 */
export function buildParametric(
  xChannel: MeasurementType = 'temperature',
  yChannel: MeasurementType = 'vibration',
  limit = 220,
): ParametricPoint[] {
  return mockComponents.slice(0, limit).map((component) => {
    const x = generateMeasurementSeries(component.componentId, xChannel, { points: 6, hoursSpan: 24 });
    const y = generateMeasurementSeries(component.componentId, yChannel, { points: 6, hoursSpan: 24 });

    return {
      componentId: component.componentId,
      lotNumber: component.lotNumber,
      x: x.stats.mean,
      y: y.stats.mean,
      healthScore: component.healthScore,
      riskLevel: component.riskLevel,
    } satisfies ParametricPoint;
  });
}

export function buildHistogram(channel: MeasurementType = 'temperature', bins = 14): HistogramBin[] {
  const sampleIds = mockComponents.slice(0, 40).map((component) => component.componentId);
  const values = generateChannelDistribution(sampleIds, channel);
  if (values.length === 0) return [];

  const descriptor = MEASUREMENT_CATALOG[channel];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const width = (max - min) / bins || 1;

  return Array.from({ length: bins }, (_, index) => {
    const binStart = min + index * width;
    const binEnd = binStart + width;
    const count = values.filter((value) =>
      index === bins - 1 ? value >= binStart && value <= binEnd : value >= binStart && value < binEnd,
    ).length;

    return {
      binStart: roundTo(binStart, descriptor.precision),
      binEnd: roundTo(binEnd, descriptor.precision),
      label: `${binStart.toFixed(descriptor.precision)}`,
      count,
    } satisfies HistogramBin;
  });
}

export function buildBoxPlots(channel: MeasurementType = 'temperature'): BoxPlotSeries[] {
  return mockLots.slice(0, 8).map((lot) => {
    const ids = mockComponents
      .filter((component) => component.lotId === lot.id)
      .slice(0, 12)
      .map((component) => component.componentId);
    const summary = summariseDistribution(generateChannelDistribution(ids, channel));

    return { label: lot.lotNumber.replace('LOT-2026-', 'L'), ...summary } satisfies BoxPlotSeries;
  });
}

/**
 * Correlation matrix across channels. Values are stable rather than random:
 * a correlation grid that reshuffles on every render is worse than none.
 */
const CORRELATION_TABLE: Record<string, number> = {
  'temperature|voltage': -0.62,
  'temperature|vibration': 0.41,
  'temperature|pressure': -0.28,
  'temperature|current': 0.58,
  'temperature|humidity': -0.19,
  'temperature|stress': 0.79,
  'voltage|vibration': -0.22,
  'voltage|pressure': 0.14,
  'voltage|current': -0.71,
  'voltage|humidity': 0.08,
  'voltage|stress': -0.44,
  'vibration|pressure': -0.11,
  'vibration|current': 0.26,
  'vibration|humidity': 0.05,
  'vibration|stress': 0.66,
  'pressure|current': -0.09,
  'pressure|humidity': -0.74,
  'pressure|stress': -0.21,
  'current|humidity': 0.03,
  'current|stress': 0.49,
  'humidity|stress': -0.16,
};

export function buildCorrelation(): CorrelationCell[] {
  const channels: MeasurementType[] = ['temperature', 'voltage', 'vibration', 'pressure', 'current', 'humidity', 'stress'];

  return channels.flatMap((x) =>
    channels.map((y) => {
      const coefficient =
        x === y ? 1 : (CORRELATION_TABLE[`${x}|${y}`] ?? CORRELATION_TABLE[`${y}|${x}`] ?? 0);
      return { x, y, coefficient, sampleSize: 1842 } satisfies CorrelationCell;
    }),
  );
}

export function buildAnalyticsBundle(): AnalyticsBundle {
  return {
    trend: buildTrendSeries(),
    componentPerformance: buildComponentPerformance(),
    lotComparison: buildLotComparison(),
    failurePatterns: buildFailurePatterns(),
    parametric: buildParametric(),
    histogram: buildHistogram(),
    boxPlots: buildBoxPlots(),
    correlation: buildCorrelation(),
  };
}
