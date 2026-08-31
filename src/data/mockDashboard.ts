import type { AnomalyTrendPoint, DashboardData, HealthTrendPoint, Kpi } from '@/types/dashboard';
import type { Trend } from '@/types/common';
import { average } from '@/utils/collections';
import { daysAgo, iso, NOW } from '@/utils/dateUtils';
import { clamp, rng, roundTo } from '@/utils/random';
import { mockComponents } from './mockComponents';
import { mockLots } from './mockLots';
import { mockAnomalies } from './mockAnomalies';
import { mockRecommendations } from './mockPredictions';
import { buildRiskDistribution } from './mockRisks';
import { systemHealthScore } from './mockSystem';

const random = rng(102030);

/**
 * Sparklines are the last 14 periods of the same metric the KPI reports, so
 * the little chart and the big number can never disagree.
 */
function sparkline(end: number, volatility: number, drift: number): number[] {
  const points: number[] = [];
  let value = end - drift;
  for (let i = 0; i < 14; i += 1) {
    value += drift / 14 + random.normal(0, volatility);
    points.push(roundTo(Math.max(0, value), 2));
  }
  points[points.length - 1] = roundTo(end, 2);
  return points;
}

function trend(current: number, previous: number, higherIsBetter: boolean, volatility: number): Trend {
  const changePercent = previous === 0 ? 0 : roundTo(((current - previous) / previous) * 100, 1);
  return {
    direction: changePercent > 0.4 ? 'up' : changePercent < -0.4 ? 'down' : 'flat',
    changePercent,
    previousValue: roundTo(previous, 1),
    periodLabel: 'vs. previous 30 days',
    higherIsBetter,
    sparkline: sparkline(current, volatility, current - previous),
  };
}

const activeComponents = mockComponents.filter((component) => component.status !== 'critical').length;
const highRisk = mockComponents.filter(
  (component) => component.riskLevel === 'high' || component.riskLevel === 'critical',
).length;
const anomalyCount = mockAnomalies.length;
const predictionAccuracy = 92.4;

export const mockKpis: Kpi[] = [
  {
    id: 'total-lots',
    label: 'Total Lots',
    value: mockLots.length,
    format: 'integer',
    trend: trend(mockLots.length, 10, true, 0.4),
    context: `${mockLots.filter((lot) => lot.testStatus === 'in-progress').length} in screening`,
    intent: 'neutral',
  },
  {
    id: 'active-components',
    label: 'Active Components',
    value: activeComponents,
    format: 'integer',
    trend: trend(activeComponents, activeComponents - 64, true, 6),
    context: `${mockComponents.length} monitored in total`,
    intent: 'neutral',
  },
  {
    id: 'high-risk-components',
    label: 'High Risk Components',
    value: highRisk,
    format: 'integer',
    trend: trend(highRisk, Math.round(highRisk * 0.84), false, 3),
    context: `${mockComponents.filter((c) => c.riskLevel === 'critical').length} in the critical band`,
    intent: 'critical',
  },
  {
    id: 'anomalies-detected',
    label: 'Anomalies Detected',
    value: anomalyCount,
    format: 'integer',
    trend: trend(anomalyCount, Math.round(anomalyCount * 0.91), false, 4),
    context: `${mockAnomalies.filter((a) => a.status === 'new').length} awaiting triage`,
    intent: 'warning',
  },
  {
    id: 'prediction-accuracy',
    label: 'Prediction Accuracy',
    value: predictionAccuracy,
    format: 'percent',
    trend: trend(predictionAccuracy, 90.1, true, 0.5),
    context: '168 h horizon, holdout set',
    intent: 'healthy',
  },
  {
    id: 'system-health',
    label: 'System Health',
    value: roundTo(systemHealthScore, 1),
    format: 'score',
    trend: trend(systemHealthScore, systemHealthScore + 0.9, true, 0.3),
    context: 'AI service degraded',
    intent: 'warning',
  },
];

export function buildHealthTrend(days = 30): HealthTrendPoint[] {
  const current = average(mockComponents.map((component) => component.healthScore));

  return Array.from({ length: days }, (_, index) => {
    const progress = index / (days - 1);
    const mean = clamp(current + 9 - progress * 9 + random.normal(0, 0.8), 30, 100);

    return {
      date: iso(daysAgo(days - 1 - index)),
      averageHealth: roundTo(mean, 1),
      p10Health: roundTo(clamp(mean - 17 - progress * 5, 5, 100), 1),
      p90Health: roundTo(clamp(mean + 9 - progress * 1.5, 5, 100), 1),
      componentsMonitored: Math.round(mockComponents.length * (0.72 + progress * 0.28)),
    } satisfies HealthTrendPoint;
  });
}

export function buildAnomalyTrend(days = 30): AnomalyTrendPoint[] {
  return Array.from({ length: days }, (_, index) => {
    const progress = index / (days - 1);
    const dayStart = daysAgo(days - 1 - index);
    dayStart.setHours(0, 0, 0, 0);

    const base = 3 + progress * 7;
    return {
      date: iso(dayStart),
      isolationForest: Math.max(0, Math.round(base + random.normal(0, 1.4))),
      localOutlierFactor: Math.max(0, Math.round(base * 0.68 + random.normal(0, 1.1))),
      autoencoder: Math.max(0, Math.round(base * 0.52 + random.normal(0, 0.9))),
      resolved: Math.max(0, Math.round(base * 0.74 + random.normal(0, 1.2))),
    } satisfies AnomalyTrendPoint;
  });
}

export function buildDashboard(): DashboardData {
  return {
    kpis: mockKpis,
    healthTrend: buildHealthTrend(),
    anomalyTrend: buildAnomalyTrend(),
    riskDistribution: buildRiskDistribution(),
    insights: mockRecommendations,
    generatedAt: iso(NOW),
  };
}
