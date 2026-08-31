import type { HealthStatus, RiskLevel, Severity } from '@/types/common';
import type { ServiceStatus } from '@/types/system';

/**
 * Risk and health semantics live here so a threshold change is a one-line edit
 * rather than a search across forty components.
 *
 * The boundaries mirror the platform defaults in Administration → Settings →
 * Risk Thresholds; when the backend is connected, `settingsService` supplies
 * the live values and these become the fallback.
 */
export const RISK_BOUNDARIES = { lowMax: 39, mediumMax: 64, highMax: 84 } as const;

export function riskLevelFromScore(score: number): RiskLevel {
  if (score <= RISK_BOUNDARIES.lowMax) return 'low';
  if (score <= RISK_BOUNDARIES.mediumMax) return 'medium';
  if (score <= RISK_BOUNDARIES.highMax) return 'high';
  return 'critical';
}

export function healthStatusFromScore(score: number): HealthStatus {
  if (score >= 85) return 'healthy';
  if (score >= 70) return 'monitoring';
  if (score >= 55) return 'at-risk';
  return 'critical';
}

/** Matrix cell level from the 1–5 probability/impact axes. */
export function riskLevelFromMatrix(probability: number, impact: number): RiskLevel {
  const product = probability * impact;
  if (product >= 16) return 'critical';
  if (product >= 10) return 'high';
  if (product >= 5) return 'medium';
  return 'low';
}

export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export const HEALTH_STATUS_LABELS: Record<HealthStatus, string> = {
  healthy: 'Healthy',
  monitoring: 'Monitoring',
  'at-risk': 'At Risk',
  critical: 'Critical',
};

export const SEVERITY_LABELS: Record<Severity, string> = {
  critical: 'Critical',
  warning: 'Warning',
  info: 'Information',
};

/**
 * Tailwind class bundles per semantic level.
 *
 * Colour is never the sole carrier of meaning — every consumer of these tokens
 * also renders an icon and a text label (see `StatusBadge` / `RiskBadge`).
 */
export interface LevelTokens {
  /** Soft background + readable text, for badges and table cells. */
  soft: string;
  /** Solid fill, for the rare case where a level must dominate. */
  solid: string;
  /** Text only. */
  text: string;
  /** Border only, for outlined cards and left rails. */
  border: string;
  /** Bare CSS colour, for Recharts `fill` / `stroke` props. */
  chart: string;
}

export const RISK_TOKENS: Record<RiskLevel, LevelTokens> = {
  low: {
    soft: 'bg-healthy-soft text-healthy border-healthy/25',
    solid: 'bg-healthy text-healthy-foreground',
    text: 'text-healthy',
    border: 'border-healthy',
    chart: 'hsl(var(--healthy))',
  },
  medium: {
    soft: 'bg-warning-soft text-warning border-warning/25',
    solid: 'bg-warning text-warning-foreground',
    text: 'text-warning',
    border: 'border-warning',
    chart: 'hsl(var(--warning))',
  },
  high: {
    soft: 'bg-critical-soft text-critical border-critical/25',
    solid: 'bg-critical text-critical-foreground',
    text: 'text-critical',
    border: 'border-critical',
    chart: 'hsl(var(--critical))',
  },
  critical: {
    soft: 'bg-critical text-critical-foreground border-critical',
    solid: 'bg-critical text-critical-foreground',
    text: 'text-critical',
    border: 'border-critical',
    chart: 'hsl(var(--critical))',
  },
};

export const HEALTH_TOKENS: Record<HealthStatus, LevelTokens> = {
  healthy: RISK_TOKENS.low,
  monitoring: {
    soft: 'bg-info-soft text-info border-info/25',
    solid: 'bg-info text-info-foreground',
    text: 'text-info',
    border: 'border-info',
    chart: 'hsl(var(--info))',
  },
  'at-risk': RISK_TOKENS.medium,
  critical: RISK_TOKENS.high,
};

export const SEVERITY_TOKENS: Record<Severity, LevelTokens> = {
  critical: RISK_TOKENS.high,
  warning: RISK_TOKENS.medium,
  info: HEALTH_TOKENS.monitoring,
};

export const SERVICE_TOKENS: Record<ServiceStatus, LevelTokens> = {
  operational: RISK_TOKENS.low,
  warning: RISK_TOKENS.medium,
  critical: RISK_TOKENS.high,
  offline: {
    soft: 'bg-muted text-muted-foreground border-border',
    solid: 'bg-muted-foreground text-background',
    text: 'text-muted-foreground',
    border: 'border-border',
    chart: 'hsl(var(--muted-foreground))',
  },
};

/** Colour ramp for a 0–100 health score, used by heatmaps and score rings. */
export function healthColor(score: number): string {
  if (score >= 85) return 'hsl(var(--healthy))';
  if (score >= 70) return 'hsl(var(--info))';
  if (score >= 55) return 'hsl(var(--warning))';
  return 'hsl(var(--critical))';
}

export function riskColor(score: number): string {
  return RISK_TOKENS[riskLevelFromScore(score)].chart;
}

/**
 * Heatmap cell opacity. Floors at 0.14 so an occupied-but-low cell is still
 * visibly distinct from an empty one — an all-white cell reads as "no data".
 */
export function heatIntensity(value: number, max: number): number {
  if (max <= 0) return 0.14;
  return 0.14 + Math.min(value / max, 1) * 0.72;
}

/** Confidence banding drives wording, not just colour. */
export function confidenceLabel(confidence: number): 'High' | 'Moderate' | 'Low' {
  if (confidence >= 0.85) return 'High';
  if (confidence >= 0.65) return 'Moderate';
  return 'Low';
}

export function confidenceTokens(confidence: number): LevelTokens {
  const label = confidenceLabel(confidence);
  if (label === 'High') return RISK_TOKENS.low;
  if (label === 'Moderate') return RISK_TOKENS.medium;
  return RISK_TOKENS.high;
}

/** Sort helper so "critical first" ordering is consistent everywhere. */
export const RISK_ORDER: Record<RiskLevel, number> = { critical: 0, high: 1, medium: 2, low: 3 };
export const SEVERITY_ORDER: Record<Severity, number> = { critical: 0, warning: 1, info: 2 };
export const HEALTH_ORDER: Record<HealthStatus, number> = {
  critical: 0,
  'at-risk': 1,
  monitoring: 2,
  healthy: 3,
};
