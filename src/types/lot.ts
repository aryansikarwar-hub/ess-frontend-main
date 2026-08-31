import type { HealthStatus, ISODateString, RiskLevel } from './common';

export const ESS_PROFILES = [
  'MIL-STD-810H Thermal Cycling',
  'MIL-STD-883 Method 1010',
  'Random Vibration 20-2000 Hz',
  'Combined Thermal + Vibration',
  'Highly Accelerated Life Test',
] as const;
export type EssProfile = (typeof ESS_PROFILES)[number];

export const TEST_STATUSES = ['scheduled', 'in-progress', 'completed', 'aborted'] as const;
export type TestStatus = (typeof TEST_STATUSES)[number];

export interface Lot {
  id: string;
  /** Human-facing identifier, e.g. LOT-2026-001. */
  lotNumber: string;
  product: string;
  productCode: string;
  batch: string;
  customer: string;
  programme: string;
  essProfile: EssProfile;
  chamberId: string;
  componentCount: number;
  testDate: ISODateString;
  testCompletedAt: ISODateString | null;
  testStatus: TestStatus;
  status: HealthStatus;
  healthScore: number;
  riskScore: number;
  riskLevel: RiskLevel;
  anomalyCount: number;
  criticalAnomalyCount: number;
  predictionConfidence: number;
  yieldPercent: number;
  cyclesCompleted: number;
  cyclesPlanned: number;
  owner: string;
  updatedAt: ISODateString;
}

/** Aggregates rendered in the lot detail header and the overview tab. */
export interface LotSummary {
  lotId: string;
  healthScore: number;
  healthTrend: number;
  riskScore: number;
  riskTrend: number;
  anomalyCount: number;
  openAnomalyCount: number;
  predictionConfidence: number;
  componentsAtRisk: number;
  componentsHealthy: number;
  meanTimeToFailureHours: number | null;
  /** Percentage of expected records that arrived and passed validation. */
  dataCompleteness: number;
}

export interface LotTimelineEntry {
  id: string;
  lotId: string;
  timestamp: ISODateString;
  stage: string;
  detail: string;
  status: 'completed' | 'active' | 'pending' | 'failed';
}
