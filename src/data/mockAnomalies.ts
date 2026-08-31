import type { Anomaly, AnomalyDetail, AnomalyModel, AnomalyStats, AnomalyStatus } from '@/types/anomaly';
import { ANOMALY_MODELS } from '@/types/anomaly';
import type { Severity } from '@/types/common';
import { MEASUREMENT_CATALOG } from '@/types/measurement';
import { daysAgo, hoursAgo, iso } from '@/utils/dateUtils';
import { clamp, rng, roundTo } from '@/utils/random';
import { componentById, criticalComponents, featuredComponents, mockComponents } from './mockComponents';
import { assignableEngineers } from './mockUsers';

const random = rng(310624);

const MODEL_VERSIONS: Record<AnomalyModel, string> = {
  'Isolation Forest': 'v3.1.0',
  'Local Outlier Factor': 'v2.4.2',
  Autoencoder: 'v1.9.4',
};

const SUMMARIES: Record<string, string> = {
  temperature: 'Sustained thermal excursion above the upper control limit across consecutive dwell periods.',
  vibration: 'Amplitude spike concentrated near the structural resonance band.',
  voltage: 'Regulation ripple outside the parametric envelope during chamber ramp.',
  pressure: 'Cavity pressure decaying faster than the seal integrity limit permits.',
  current: 'Quiescent current step change without a corresponding load event.',
  humidity: 'Enclosure humidity rising in step with pressure loss.',
  stress: 'Accumulated thermal stress exceeding the fatigue budget for the cycle count.',
  cycleCount: 'Cycle counter discontinuity relative to the chamber log.',
};

function severityFromScore(score: number): Severity {
  if (score >= 0.85) return 'critical';
  if (score >= 0.68) return 'warning';
  return 'info';
}

let sequence = 4100;

function buildAnomaly(componentId: string, index: number): Anomaly {
  const component = componentById.get(componentId);
  if (!component) throw new Error(`Unknown component ${componentId}`);

  const channel = component.degradedChannels[0] ?? 'temperature';
  const model = ANOMALY_MODELS[index % ANOMALY_MODELS.length] as AnomalyModel;
  const score = roundTo(clamp(component.anomalyScore + random.float(-0.09, 0.06), 0.35, 0.99), 2);
  const severity = severityFromScore(score);

  // Older detections are more likely to be closed out; brand-new ones are not.
  const ageHours = random.int(1, 22 * 24);
  const status: AnomalyStatus =
    ageHours < 12
      ? 'new'
      : ageHours < 72
        ? random.pick(['new', 'investigating'] as const)
        : random.pick(['investigating', 'resolved', 'resolved', 'false-positive'] as const);

  sequence += 1;

  return {
    id: `anm-${sequence}`,
    anomalyId: `ANM-2026-${sequence}`,
    componentId: component.componentId,
    componentType: component.type,
    lotId: component.lotId,
    lotNumber: component.lotNumber,
    model,
    modelVersion: MODEL_VERSIONS[model],
    score,
    threshold: 0.62,
    severity,
    status,
    channel,
    detectedAt: iso(hoursAgo(ageHours)),
    resolvedAt: status === 'resolved' || status === 'false-positive' ? iso(hoursAgo(Math.max(1, ageHours - random.int(4, 40)))) : null,
    assignedTo: status === 'new' ? null : random.pick(assignableEngineers).name,
    investigationId: severity === 'critical' && random.bool(0.55) ? `CASE-2026-${random.int(120, 180)}` : null,
    summary: SUMMARIES[channel] ?? SUMMARIES.temperature!,
  };
}

const anomalySources = [
  ...featuredComponents,
  ...featuredComponents,
  ...criticalComponents.slice(0, 64),
  ...mockComponents.filter((component) => component.riskLevel === 'medium').slice(0, 52),
  ...mockComponents.filter((component) => component.riskLevel === 'low').slice(0, 18),
];

export const mockAnomalies: Anomaly[] = anomalySources
  .map((component, index) => buildAnomaly(component.componentId, index))
  .sort((a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime());

export const anomalyById = new Map<string, Anomaly>(mockAnomalies.map((anomaly) => [anomaly.anomalyId, anomaly]));

/**
 * The drawer payload. Built on demand because the context window and narrative
 * are only ever needed for the one anomaly the engineer opened.
 */
export function buildAnomalyDetail(anomalyId: string): AnomalyDetail | undefined {
  const anomaly = anomalyById.get(anomalyId) ?? mockAnomalies.find((entry) => entry.id === anomalyId);
  if (!anomaly) return undefined;

  const descriptor = MEASUREMENT_CATALOG[anomaly.channel];
  const local = rng(anomaly.anomalyId.length * 7717 + Math.round(anomaly.score * 1000));

  const expectedValue = roundTo((descriptor.nominalMin + descriptor.nominalMax) / 2, descriptor.precision);
  const span = descriptor.nominalMax - descriptor.nominalMin;
  const overshoot = span * (0.14 + anomaly.score * 0.24);
  const actual = roundTo(expectedValue + overshoot, descriptor.precision);
  const deviation = roundTo(actual - expectedValue, descriptor.precision);
  const sigma = roundTo(3.1 + anomaly.score * 4.2, 1);

  const context = Array.from({ length: 24 }, (_, index) => {
    const isAnomaly = index >= 19;
    const drift = isAnomaly ? overshoot * ((index - 18) / 5) : 0;
    return {
      timestamp: iso(hoursAgo(24 - index)),
      value: roundTo(expectedValue + drift + local.normal(0, span * 0.02), descriptor.precision),
      expected: expectedValue,
      isAnomaly,
    };
  });

  return {
    ...anomaly,
    reading: {
      actual,
      expectedMin: descriptor.nominalMin,
      expectedMax: descriptor.nominalMax,
      expectedValue,
      unit: descriptor.unit,
      deviation,
      deviationPercent: roundTo((deviation / Math.max(Math.abs(expectedValue), 1)) * 100, 1),
      deviationSigma: sigma,
      recordedAt: anomaly.detectedAt,
      cycle: local.int(48, 118),
    },
    confidence: roundTo(clamp(0.7 + anomaly.score * 0.26, 0.5, 0.98), 2),
    explanation: `${anomaly.model} ${anomaly.modelVersion} flagged this reading at a score of ${anomaly.score.toFixed(2)} against a ${anomaly.threshold} threshold. The ${descriptor.label.toLowerCase()} channel departed from its rolling baseline by ${sigma}σ over the final five dwell periods while every other channel on the component stayed inside its control limits, which rules out a chamber-wide event. ${anomaly.summary}`,
    context,
    relatedAnomalyIds: mockAnomalies
      .filter((entry) => entry.componentId === anomaly.componentId && entry.anomalyId !== anomaly.anomalyId)
      .slice(0, 3)
      .map((entry) => entry.anomalyId),
  };
}

export function buildAnomalyStats(): AnomalyStats {
  const total = mockAnomalies.length;
  const critical = mockAnomalies.filter((anomaly) => anomaly.severity === 'critical').length;
  const fresh = mockAnomalies.filter((anomaly) => anomaly.status === 'new').length;
  const resolved = mockAnomalies.filter((anomaly) => anomaly.status === 'resolved').length;
  const falsePositives = mockAnomalies.filter((anomaly) => anomaly.status === 'false-positive').length;

  const byModel = ANOMALY_MODELS.map((model) => {
    const rows = mockAnomalies.filter((anomaly) => anomaly.model === model);
    const fp = rows.filter((anomaly) => anomaly.status === 'false-positive').length;
    return {
      model,
      count: rows.length,
      precision: rows.length ? roundTo(1 - fp / rows.length, 3) : 0,
    };
  });

  const trend = Array.from({ length: 30 }, (_, index) => {
    const date = daysAgo(29 - index);
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart.getTime() + 86_400_000);

    const inDay = mockAnomalies.filter((anomaly) => {
      const detected = new Date(anomaly.detectedAt).getTime();
      return detected >= dayStart.getTime() && detected < dayEnd.getTime();
    });

    return {
      date: iso(dayStart),
      total: inDay.length,
      critical: inDay.filter((anomaly) => anomaly.severity === 'critical').length,
      resolved: inDay.filter((anomaly) => anomaly.status === 'resolved').length,
    };
  });

  return {
    total,
    critical,
    new: fresh,
    resolved,
    falsePositiveRate: total ? roundTo(falsePositives / total, 3) : 0,
    meanTimeToResolveHours: 18.4,
    byModel,
    trend,
  };
}

export const mockAnomalyStats: AnomalyStats = buildAnomalyStats();
