import type { ISODateString, RiskLevel, Severity } from './common';

export const ALERT_STATUSES = ['open', 'acknowledged', 'assigned', 'resolved', 'suppressed'] as const;
export type AlertStatus = (typeof ALERT_STATUSES)[number];

export const ALERT_SOURCES = ['risk-engine', 'anomaly-detector', 'prediction-model', 'threshold', 'pipeline'] as const;
export type AlertSource = (typeof ALERT_SOURCES)[number];

export interface Alert {
  id: string;
  alertId: string;
  title: string;
  description: string;
  severity: Severity;
  riskLevel: RiskLevel;
  riskScore: number;
  status: AlertStatus;
  source: AlertSource;
  componentId: string | null;
  componentType: string | null;
  lotId: string | null;
  lotNumber: string | null;
  /** Short natural-language statement of what the model expects to happen. */
  prediction: string | null;
  predictionConfidence: number | null;
  createdAt: ISODateString;
  acknowledgedBy: string | null;
  acknowledgedAt: ISODateString | null;
  assignedTo: string | null;
  resolvedAt: ISODateString | null;
  /** Hours remaining in the recommended response window. */
  slaHoursRemaining: number | null;
}
