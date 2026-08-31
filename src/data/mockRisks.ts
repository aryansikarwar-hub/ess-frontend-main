import type { RiskLevel } from '@/types/common';
import { RISK_LEVELS } from '@/types/common';
import type {
  RiskDistributionBucket,
  RiskHeatmapCell,
  RiskMatrixCell,
  RiskOverview,
  RiskTrendPoint,
} from '@/types/risk';
import { daysAgo, iso } from '@/utils/dateUtils';
import { average } from '@/utils/collections';
import { clamp, rng, roundTo } from '@/utils/random';
import { riskLevelFromMatrix, riskLevelFromScore } from '@/utils/riskUtils';
import { mockComponents } from './mockComponents';
import { mockLots } from './mockLots';

const random = rng(908172);

export function buildRiskDistribution(): RiskDistributionBucket[] {
  const total = mockComponents.length;
  return RISK_LEVELS.map((level) => {
    const count = mockComponents.filter((component) => component.riskLevel === level).length;
    return {
      level,
      count,
      percentage: total ? roundTo((count / total) * 100, 1) : 0,
      // Movement against the previous period — critical trending up is the
      // single number a QA manager looks for first.
      delta: level === 'critical' ? 6 : level === 'high' ? 11 : level === 'medium' ? -4 : -13,
    };
  });
}

export function buildRiskTrend(days = 30): RiskTrendPoint[] {
  const distribution = buildRiskDistribution();
  const base: Record<RiskLevel, number> = {
    low: distribution[0]?.count ?? 0,
    medium: distribution[1]?.count ?? 0,
    high: distribution[2]?.count ?? 0,
    critical: distribution[3]?.count ?? 0,
  };

  return Array.from({ length: days }, (_, index) => {
    const progress = index / (days - 1);
    // Risk migrates from the low band into high/critical over the window.
    const shift = Math.round(progress * 46);
    const low = Math.max(0, Math.round(base.low + 46 - shift + random.normal(0, 5)));
    const medium = Math.max(0, Math.round(base.medium + 14 - shift * 0.42 + random.normal(0, 4)));
    const high = Math.max(0, Math.round(base.high - 18 + shift * 0.62 + random.normal(0, 3)));
    const critical = Math.max(0, Math.round(base.critical - 9 + shift * 0.34 + random.normal(0, 2)));
    const total = low + medium + high + critical || 1;

    return {
      date: iso(daysAgo(days - 1 - index)),
      low,
      medium,
      high,
      critical,
      averageRiskScore: roundTo(
        (low * 22 + medium * 52 + high * 74 + critical * 92) / total,
        1,
      ),
    } satisfies RiskTrendPoint;
  });
}

/**
 * Probability × impact matrix.
 *
 * Axes are derived rather than stored: probability comes from the model's
 * failure probability, impact from the component's programme criticality
 * (approximated here by its lot's risk score). Empty cells are omitted so the
 * renderer can distinguish "no components here" from "zero risk".
 */
export function buildRiskMatrix(): RiskMatrixCell[] {
  const cells = new Map<string, RiskMatrixCell>();

  mockComponents.forEach((component) => {
    const probability = clamp(Math.ceil(component.failureProbability * 5), 1, 5);
    const lot = mockLots.find((entry) => entry.id === component.lotId);
    const impact = clamp(Math.ceil(((lot?.riskScore ?? 50) / 100) * 5), 1, 5);
    const key = `${probability}:${impact}`;

    const existing = cells.get(key);
    if (existing) {
      existing.count += 1;
      if (existing.componentIds.length < 12) existing.componentIds.push(component.componentId);
    } else {
      cells.set(key, {
        probability,
        impact,
        count: 1,
        level: riskLevelFromMatrix(probability, impact),
        componentIds: [component.componentId],
      });
    }
  });

  return Array.from(cells.values());
}

/** Lot × measurement-channel risk grid. */
export function buildRiskHeatmap(): RiskHeatmapCell[] {
  const categories = ['Thermal', 'Vibration', 'Electrical', 'Pressure', 'Environmental'];

  return mockLots.flatMap((lot) =>
    categories.map((category, index) => {
      const components = mockComponents.filter((component) => component.lotId === lot.id);
      const bias = [1.08, 0.94, 1.02, 0.88, 0.79][index] ?? 1;
      const value = clamp(Math.round(lot.riskScore * bias + random.normal(0, 6)), 2, 99);

      return {
        lotId: lot.id,
        lotNumber: lot.lotNumber,
        category,
        value,
        level: riskLevelFromScore(value),
        componentCount: Math.round(components.length / categories.length),
      } satisfies RiskHeatmapCell;
    }),
  );
}

export function buildRiskOverview(): RiskOverview {
  const distribution = buildRiskDistribution();
  const scores = mockComponents.map((component) => component.riskScore);

  return {
    averageRiskScore: roundTo(average(scores), 1),
    averageRiskDelta: 4.8,
    criticalCount: distribution.find((bucket) => bucket.level === 'critical')?.count ?? 0,
    highCount: distribution.find((bucket) => bucket.level === 'high')?.count ?? 0,
    componentsAssessed: mockComponents.length,
    acknowledgedRate: 0.68,
    distribution,
    trend: buildRiskTrend(),
    matrix: buildRiskMatrix(),
    heatmap: buildRiskHeatmap(),
  };
}

export const mockRiskOverview: RiskOverview = buildRiskOverview();
